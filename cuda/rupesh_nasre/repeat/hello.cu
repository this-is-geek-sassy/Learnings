// #include <__clang_cuda_runtime_wrapper.h>
#include <stdio.h>
#include <cuda.h>

__global__ void dkernel() {
    printf("Hello World\n");
}
int main() {
    // printf("Hello world.\n");
    dkernel<<<1,1>>>();
    cudaDeviceSynchronize();
    return 0;
}