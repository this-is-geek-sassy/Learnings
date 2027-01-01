#include <stdio.h>
#include <cuda.h>
#define N 100

__global__ void fun(int *a) {
    a[threadIdx.x] = threadIdx.x * threadIdx.x;
    printf("a = %i\n", a);
}

int main() {
    // int a[N], i;
    // for (i = 0; i<N; i++) {
    //     a[i] = i*i;
    // }

    int a[N], *da;
    cudaMalloc(&da, N*sizeof(int));
    fun<<<1, N>>>(da);
    cudaMemcpy(a, da, N*sizeof(int), cudaMemcpyDeviceToHost);  // blocking call

    for (int i=0; i<N; i++) {
        printf("%d ", a[i]);
    }
    printf("\n");
    return 0;
}