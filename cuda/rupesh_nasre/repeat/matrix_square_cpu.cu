// Matrix squaring on the CPU (reference: Rupesh Nasre's "Matrix Squaring" slide)
// result = matrix * matrix, row-major, N x N, unsigned arithmetic.
//
// Build:  nvcc -O2 -ccbin g++-14 -o matrix_square_cpu matrix_square_cpu.cu
//         (nvcc 12.9 rejects gcc 15, hence -ccbin g++-14)
// Run:    ./matrix_square_cpu [N] [cpu|gpu|both]
//           N     matrix size, default 64 (as on the slide)
//           cpu   run only the CPU versions
//           gpu   run only the GPU; result spot-checked on ~1000 elements
//           both  run CPU and GPU, and check every GPU element (default)
//         e.g. ./matrix_square_cpu 1024 cpu
//
// CPU-only copy of this program (no CUDA, builds with g++): matrix_square_cpu.cpp
//
// A progress bar shows how many rows of the result are done / remaining.
// Drawing the bar is NOT timed: the stopwatch is paused while the bar is drawn,
// so the reported times are compute-only.

#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>

// Abort with file:line on any CUDA API error.
#define CUDA_CHECK(call)                                                          \
    do {                                                                          \
        cudaError_t err_ = (call);                                                \
        if (err_ != cudaSuccess) {                                                \
            fprintf(stderr, "CUDA error %s at %s:%d: %s\n", cudaGetErrorName(err_), \
                    __FILE__, __LINE__, cudaGetErrorString(err_));                \
            exit(1);                                                              \
        }                                                                         \
    } while (0)

// ---- Progress bar with a stopwatch that pauses while drawing -----------------
struct Progress {
    using clock = std::chrono::steady_clock;

    const char *label;
    unsigned total;          // total units of work (rows of the result)
    int last_pct = -1;       // last percentage drawn (redraw only on change)
    double compute_ms = 0;   // accumulated compute time, drawing excluded
    clock::time_point t0;

    Progress(const char *label, unsigned total) : label(label), total(total) {}

    void start() {
        last_pct = -1;
        compute_ms = 0;
        draw(0);
        t0 = clock::now();                  // stopwatch runs only from here
    }

    // Called after each finished row. Pauses the stopwatch, maybe redraws, resumes.
    void tick(unsigned done) {
        auto t1 = clock::now();
        compute_ms += std::chrono::duration<double, std::milli>(t1 - t0).count();
        int pct = (int)(100.0 * done / total);
        if (pct != last_pct) draw(done);
        t0 = clock::now();                  // resume after drawing
    }

    void finish() {
        draw(total);
        printf("  (%.3f ms)\n", compute_ms);
    }

    void draw(unsigned done) {
        const int width = 40;
        int pct = (int)(100.0 * done / total);
        int filled = (int)((double)width * done / total);
        last_pct = pct;
        printf("\r%-14s [", label);
        for (int i = 0; i < width; ++i) fputs(i < filled ? "\u2588" : "\u2591", stdout);
        printf("] %3d%%  done %u / remaining %u rows", pct, done, total - done);
        fflush(stdout);
    }
};

// ---- Exactly the slide's version (ii-jj-kk loop order) ----------------------
// NOTE: uses +=, so result MUST be zeroed beforehand.
// The only addition is the optional progress tick after each row.
void squarecpu(unsigned *matrix, unsigned *result, unsigned matrixsize /* = 64 */,
               Progress *p = nullptr) {
    for (unsigned ii = 0; ii < matrixsize; ++ii) {
        for (unsigned jj = 0; jj < matrixsize; ++jj) {
            for (unsigned kk = 0; kk < matrixsize; ++kk) {
                result[ii * matrixsize + jj] +=
                    matrix[ii * matrixsize + kk] * matrix[kk * matrixsize + jj];
            }
        }
        if (p) p->tick(ii + 1);
    }
}

// ---- Same math, ii-kk-jj order: inner loop walks rows (unit stride) ---------
// matrix[kk*N + jj] and result[ii*N + jj] are both contiguous in jj,
// so this is cache-friendly (and auto-vectorizable).
void squarecpu_ikj(unsigned *matrix, unsigned *result, unsigned matrixsize,
                   Progress *p = nullptr) {
    for (unsigned ii = 0; ii < matrixsize; ++ii) {
        for (unsigned kk = 0; kk < matrixsize; ++kk) {
            unsigned a = matrix[ii * matrixsize + kk];
            for (unsigned jj = 0; jj < matrixsize; ++jj) {
                result[ii * matrixsize + jj] += a * matrix[kk * matrixsize + jj];
            }
        }
        if (p) p->tick(ii + 1);
    }
}

// Runs f(progress) `reps` times and returns the best compute-only time.
template <typename F>
double time_ms(const char *name, F f, unsigned N, unsigned *result, size_t bytes,
                int reps = 5) {
    double best = 1e30;
    char label[64];
    for (int r = 0; r < reps; ++r) {
        memset(result, 0, bytes);                       // zero before each run (untimed)
        snprintf(label, sizeof label, "%s %d/%d", name, r + 1, reps);
        Progress p(label, N);
        p.start();
        f(&p);
        p.finish();
        if (p.compute_ms < best) best = p.compute_ms;
    }
    return best;
}

// One thread per row of the result. Rows are spread across as many blocks as
// needed: global row id = blockIdx.x * blockDim.x + threadIdx.x.
// Launch with ceil(N / threads_per_block) blocks; the last block may have
// more threads than remaining rows, so those extra threads must exit.
__global__ void kernel1 (unsigned *matrix, unsigned *result, unsigned matrix_size) {

    unsigned id = blockIdx.x * blockDim.x + threadIdx.x;
    if (id >= matrix_size) return;           // guard: surplus threads in the last block

    for (int j=0; j<matrix_size; j++) {
        for (int k=0; k<matrix_size; k++) {
            result[id * matrix_size + j] += matrix[id * matrix_size + k] * matrix[k * matrix_size + j];
        }
    }
}

// One element of matrix * matrix, computed directly: O(N) work.
unsigned square_element(const unsigned *matrix, unsigned N, unsigned i, unsigned j) {
    unsigned sum = 0;
    for (unsigned k = 0; k < N; ++k) sum += matrix[i * N + k] * matrix[k * N + j];
    return sum;
}

// ---- GPU: allocate, copy, run kernel1 (timed), copy back, check vs CPU ----
// `expected` is a full CPU result to compare against, or nullptr (gpu-only mode):
// then a sample of elements is recomputed on the CPU instead.
void run_gpu(unsigned *matrix, unsigned *expected, unsigned N, size_t bytes) {
    unsigned *res_gpu = (unsigned *)malloc(bytes);
    if (!res_gpu) { fprintf(stderr, "malloc failed\n"); exit(1); }

    unsigned *d_matrix, *d_result;
    CUDA_CHECK(cudaMalloc(&d_matrix, bytes));
    CUDA_CHECK(cudaMalloc(&d_result, bytes));

    // CUDA events time work on the GPU itself (resolution ~0.5 us). Host timers
    // around a kernel launch would only measure the (asynchronous) launch call.
    cudaEvent_t ev_start, ev_stop;
    CUDA_CHECK(cudaEventCreate(&ev_start));
    CUDA_CHECK(cudaEventCreate(&ev_stop));
    float ms;

    // Host -> device copy (timed separately from the kernel)
    CUDA_CHECK(cudaEventRecord(ev_start));
    CUDA_CHECK(cudaMemcpy(d_matrix, matrix, bytes, cudaMemcpyHostToDevice));
    CUDA_CHECK(cudaEventRecord(ev_stop));
    CUDA_CHECK(cudaEventSynchronize(ev_stop));
    CUDA_CHECK(cudaEventElapsedTime(&ms, ev_start, ev_stop));
    float t_h2d = ms;

    // Launch configuration: fixed block size, enough blocks to cover all N rows.
    // (A single block is capped at 1024 threads, so <<<1, N>>> fails for N > 1024.)
    const unsigned THREADS = 256;
    const unsigned BLOCKS  = (N + THREADS - 1) / THREADS;   // ceil(N / THREADS)

    // Warm-up launch: the first launch pays one-time costs (context/module
    // load, clocks ramping up), so it is not counted.
    CUDA_CHECK(cudaMemset(d_result, 0, bytes));
    kernel1<<<BLOCKS, THREADS>>>(d_matrix, d_result, N);
    CUDA_CHECK(cudaGetLastError());          // bad launch config
    CUDA_CHECK(cudaDeviceSynchronize());     // errors raised while the kernel ran

    // Timed launches: best of GPU_REPS, kernel only (memset is outside the events).
    const int GPU_REPS = 5;
    float t_kernel = 1e30f;
    for (int r = 0; r < GPU_REPS; ++r) {
        CUDA_CHECK(cudaMemset(d_result, 0, bytes));
        CUDA_CHECK(cudaEventRecord(ev_start));
        kernel1<<<BLOCKS, THREADS>>>(d_matrix, d_result, N);
        CUDA_CHECK(cudaEventRecord(ev_stop));
        CUDA_CHECK(cudaGetLastError());
        CUDA_CHECK(cudaEventSynchronize(ev_stop));
        CUDA_CHECK(cudaEventElapsedTime(&ms, ev_start, ev_stop));
        if (ms < t_kernel) t_kernel = ms;
    }

    // Device -> host copy of the result
    CUDA_CHECK(cudaEventRecord(ev_start));
    CUDA_CHECK(cudaMemcpy(res_gpu, d_result, bytes, cudaMemcpyDeviceToHost));
    CUDA_CHECK(cudaEventRecord(ev_stop));
    CUDA_CHECK(cudaEventSynchronize(ev_stop));
    CUDA_CHECK(cudaEventElapsedTime(&ms, ev_start, ev_stop));
    float t_d2h = ms;

    // GPU vs CPU: report mismatches but still print the timings (check is untimed)
    unsigned gpu_bad = 0, first_bad = 0, first_want = 0, checked = 0;
    if (expected) {                              // full check against a CPU result
        for (unsigned i = 0; i < N * N; ++i, ++checked) {
            if (res_gpu[i] != expected[i]) {
                if (!gpu_bad) { first_bad = i; first_want = expected[i]; }
                ++gpu_bad;
            }
        }
    } else {                                     // spot check: first, last + samples
        const unsigned SAMPLES = 1000;
        unsigned long long x = 88172645463325252ULL;            // fixed seed (xorshift)
        for (unsigned s = 0; s < SAMPLES + 2; ++s, ++checked) {
            unsigned idx;
            if      (s == 0) idx = 0;
            else if (s == 1) idx = N * N - 1;
            else { x ^= x << 13; x ^= x >> 7; x ^= x << 17; idx = (unsigned)(x % ((unsigned long long)N * N)); }
            unsigned want = square_element(matrix, N, idx / N, idx % N);
            if (res_gpu[idx] != want) {
                if (!gpu_bad) { first_bad = idx; first_want = want; }
                ++gpu_bad;
            }
        }
    }

    if (!expected) printf("\nN = %u\n", N);      // gpu-only: CPU summary did not print it
    printf("\nGPU kernel1 <<<%u, %u>>>  (%u threads for %u rows)\n", BLOCKS, THREADS, BLOCKS * THREADS, N);
    printf("  H2D copy            = %.3f ms\n", t_h2d);
    printf("  kernel              = %.3f ms  (best of %d, after 1 warm-up)\n", t_kernel, GPU_REPS);
    printf("  D2H copy            = %.3f ms\n", t_d2h);
    printf("  total (H2D+kern+D2H)= %.3f ms\n", t_h2d + t_kernel + t_d2h);
    const char *how = expected ? "all" : "spot-checked";
    if (gpu_bad)
        printf("  GPU result WRONG: %u / %u %s elements differ (first at %u: gpu %u vs cpu %u)\n",
               gpu_bad, checked, how, first_bad, res_gpu[first_bad], first_want);
    else
        printf("  GPU result matches CPU (%u %s elements)\n", checked, how);

    CUDA_CHECK(cudaEventDestroy(ev_start));
    CUDA_CHECK(cudaEventDestroy(ev_stop));
    CUDA_CHECK(cudaFree(d_matrix));
    CUDA_CHECK(cudaFree(d_result));
    free(res_gpu);
}

int main(int argc, char **argv) {
    unsigned N = (argc > 1) ? (unsigned)atoi(argv[1]) : 64;
    const char *mode = (argc > 2) ? argv[2] : "both";
    bool run_cpu_part, run_gpu_part;
    if      (strcmp(mode, "cpu")  == 0) { run_cpu_part = true;  run_gpu_part = false; }
    else if (strcmp(mode, "gpu")  == 0) { run_cpu_part = false; run_gpu_part = true;  }
    else if (strcmp(mode, "both") == 0) { run_cpu_part = true;  run_gpu_part = true;  }
    else {
        fprintf(stderr, "usage: %s [N] [cpu|gpu|both]   (unknown mode '%s')\n", argv[0], mode);
        return 1;
    }
    if (N == 0) { fprintf(stderr, "N must be a positive integer\n"); return 1; }
    size_t bytes = (size_t)N * N * sizeof(unsigned);

    unsigned *matrix = (unsigned *)malloc(bytes);
    if (!matrix) { fprintf(stderr, "malloc failed\n"); return 1; }
    for (unsigned i = 0; i < N * N; ++i) matrix[i] = i % 10;   // small values

    unsigned *res1 = nullptr, *res2 = nullptr;

    // ---- CPU (cpu and both modes; in both mode it is also the GPU reference) -----
    if (run_cpu_part) {
        res1 = (unsigned *)malloc(bytes);
        res2 = (unsigned *)malloc(bytes);
        if (!res1 || !res2) { fprintf(stderr, "malloc failed\n"); return 1; }

        double t1 = time_ms("ijk", [&](Progress *p) { squarecpu(matrix, res1, N, p); }, N, res1, bytes);
        double t2 = time_ms("ikj", [&](Progress *p) { squarecpu_ikj(matrix, res2, N, p); }, N, res2, bytes);

        // correctness: both CPU orders must give identical results
        for (unsigned i = 0; i < N * N; ++i) {
            if (res1[i] != res2[i]) {
                fprintf(stderr, "Mismatch at %u: %u vs %u\n", i, res1[i], res2[i]);
                return 1;
            }
        }

        printf("\nN = %u\n", N);
        printf("CPU time (slide, ijk) = %.3f ms  (best of 5, progress bar excluded)\n", t1);
        printf("CPU time (ikj)        = %.3f ms  (best of 5, progress bar excluded)\n", t2);
        printf("result[0] = %u, result[N*N-1] = %u  (CPU results match)\n", res1[0], res1[N * N - 1]);
    }

    // ---- GPU (gpu and both modes) -------------------------------------------------
    // res1 is the full CPU result in both mode, nullptr in gpu mode (spot check).
    if (run_gpu_part) run_gpu(matrix, res1, N, bytes);

    free(matrix); free(res1); free(res2);
    return 0;
}
