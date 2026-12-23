// #include <__clang_cuda_runtime_wrapper.h>
#include <stdio.h>
#include <cuda.h>

__global__ void dkernel() {
    printf("Hello World\n");
}
int main() {
    // printf("Hello world.\n");
    // for (int i=1; i<=3000; i++)
    dkernel<<<1,32>>>();
    cudaDeviceSynchronize();
    return 0;
}