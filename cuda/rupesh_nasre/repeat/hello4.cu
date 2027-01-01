#include <stdio.h>
#include <cuda.h>

const char *msg = "Hello world\n";

__global__ void dkernel() {
    printf(msg);
}

int main() {
    dkernel<<<1, 32>>>();
    cudaDeviceSynchronize();
    return 0;
}