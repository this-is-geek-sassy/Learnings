#include <stdio.h>
#include <cuda.h>

#define N 5
#define M 6

__global__ void dkernel1(unsigned *matrix) {
    // block is (N, M): x -> row (0..N-1), y -> column (0..M-1)
    unsigned id = threadIdx.x * blockDim.y + threadIdx.y;   // row * M + col
    matrix[id] = id;
}

__global__ void dkernel2(unsigned *matrix) {
    // block is (M, N): x -> column (0..M-1), y -> row (0..N-1)
    unsigned id = threadIdx.x + blockDim.x * threadIdx.y;
    matrix[id] = id;
}

int main() {
    dim3 block(M, N, 1);
    unsigned *matrix, *hmatrix;

    cudaMalloc(&matrix, N * M * sizeof(unsigned));
    hmatrix = (unsigned *)malloc(N * M * sizeof(unsigned));

    dkernel2<<<1, block>>>(matrix);
    cudaError_t err = cudaGetLastError();
    if (err != cudaSuccess) {
        printf("Launch error: %s\n", cudaGetErrorString(err));
        return 1;
    }

    // cudaMemcpy waits for the kernel to finish before it copies
    cudaMemcpy(hmatrix, matrix, N * M * sizeof(unsigned), cudaMemcpyDeviceToHost);

    for (unsigned ii = 0; ii < N; ++ii) {
        for (unsigned jj = 0; jj < M; ++jj) {
            printf("%2d ", hmatrix[ii * M + jj]);
        }
        printf("\n");
    }

    cudaFree(matrix);
    free(hmatrix);
    return 0;
}