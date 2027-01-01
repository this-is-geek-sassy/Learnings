// Matrix squaring on the CPU (reference: Rupesh Nasre's "Matrix Squaring" slide)
// result = matrix * matrix, row-major, N x N, unsigned arithmetic.
//
// CPU-only version of matrix_square_cpu.cu (same code, GPU parts removed).
//
// Build:  g++ -O2 -o matrix_square_cpu matrix_square_cpu.cpp
// Run:    ./matrix_square_cpu [N]      (N = matrix size, default 64 as on the slide)
//         ./matrix_square_cpu 1024     (bigger N to see the cache effect)
//
// A progress bar shows how many rows of the result are done / remaining.
// Drawing the bar is NOT timed: the stopwatch is paused while the bar is drawn,
// so the reported times are compute-only.

#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>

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

int main(int argc, char **argv) {
    unsigned N = (argc > 1) ? (unsigned)atoi(argv[1]) : 64;
    if (N == 0) { fprintf(stderr, "N must be a positive integer\n"); return 1; }
    size_t bytes = (size_t)N * N * sizeof(unsigned);

    unsigned *matrix = (unsigned *)malloc(bytes);
    if (!matrix) { fprintf(stderr, "malloc failed\n"); return 1; }
    for (unsigned i = 0; i < N * N; ++i) matrix[i] = i % 10;   // small values

    unsigned *res1 = (unsigned *)malloc(bytes);
    unsigned *res2 = (unsigned *)malloc(bytes);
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

    free(matrix); free(res1); free(res2);
    return 0;
}
