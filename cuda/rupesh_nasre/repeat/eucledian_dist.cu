#include <iostream>
#include <cuda.h>
#include <vector>

__global__ void dist_kernel (int *points_x, int *points_y, int no_points, float *distance) {
    
    unsigned i = blockIdx.x * blockDim.x + threadIdx.x;
    unsigned j = blockIdx.y * blockDim.x + threadIdx.y;

    if (i < no_points && j < no_points) {
        float dx = (float)(points_x[i] - points_x[j]);
        float dy = (float)(points_y[i] - points_y[j]);
        distance[i*no_points + j] = sqrtf(dx*dx + dy*dy);
    }
}

int main() {
    std::cout << "How many points?\n";
    int no_points;
    std::cin >> no_points;

    int points_x[no_points], points_y[no_points];

    int *d_x, *d_y;
    float *d_dist;
    size_t pts_bytes  = no_points * sizeof(int);
    size_t dist_bytes = (size_t)no_points * no_points * sizeof(float);


    std::cout << "Enter points as x,y (separated by spaces or newlines):\n";
    for (int i = 0; i < no_points; ++i) {
        char comma;
        if (!(std::cin >> points_x[i] >> comma >> points_y[i]) || comma != ',') {
            std::cerr << "Bad input at point " << i << "\n";
            return 1;
        }
    }

    cudaMalloc(&d_x, pts_bytes);
    cudaMalloc(&d_y, pts_bytes);
    cudaMalloc(&d_dist, dist_bytes);
    cudaMemcpy(d_x, points_x, pts_bytes, cudaMemcpyHostToDevice);
    cudaMemcpy(d_y, points_y, pts_bytes, cudaMemcpyHostToDevice);
    
    dim3 block(16, 16);
    dim3 grid((no_points + 15)/16, (no_points + 15)/16);
    dist_kernel<<<grid, block>>>(d_x, d_y, no_points, d_dist);
    cudaError_t err = cudaGetLastError();
    if (err != cudaSuccess) {
        std::cerr << "Launch error: " << cudaGetErrorString(err) << "\n";
        return 1;
    }

    std::vector<float> dist(no_points * no_points);
    cudaMemcpy(dist.data(), d_dist, dist_bytes, cudaMemcpyDeviceToHost);

    for (int i = 0; i < no_points; ++i) {
        for (int j = 0; j < no_points; ++j)
            printf("%8.3f ", dist[i * no_points + j]);
        printf("\n");
    }

    cudaFree(d_x); cudaFree(d_y); cudaFree(d_dist);
    return 0;
}