#include <iostream>
// #include <stdio.h>
#include <cuda.h>
#define BLOCKSIZE 1024

__global__ void dkernel (unsigned *vector, unsigned N) {
	unsigned id = blockIdx.x * blockDim.x + threadIdx.x;
	if (id < N)
		vector[id] = id;
}

int main(int nn, char *str[]) {
	unsigned N = atoi(str[1]);
	unsigned *vector, *hvector;
	cudaMalloc(&vector, N*sizeof(unsigned));
	hvector = (unsigned *) malloc(N*sizeof(unsigned));

	unsigned nblocks = ceil(1.0*N/BLOCKSIZE);
	std::cout << "nblocks = " << nblocks << std::endl;

	dkernel<<<nblocks, BLOCKSIZE>>>(vector, N);

	cudaMemcpy(hvector, vector, N*sizeof(unsigned), cudaMemcpyDeviceToHost);

	for (uint32_t i=0; i<N; i++) {
		std::cout << hvector[i] << " ";
	}
	std::cout << std::endl;
	cudaFree(vector);
	free(hvector);
	return 0;
}
