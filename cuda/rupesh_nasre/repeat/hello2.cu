#include <stdio.h>
#include <cuda.h>
#define N 100

// __global__ void fun() {
//     for (int i=0; i<N; i++) {
//         printf("%d\n", i);
//     }
// }
__global__ void fun() {
    printf("%d\n", threadIdx.x);
}
int main() {
    // int i;
    // for (i=0; i<N; i++) {
    //     printf("%d\n", i);
    // }

    fun<<<1,N>>>();
    cudaDeviceSynchronize();
    return 0;
}