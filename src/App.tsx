import { RouterProvider } from '@tanstack/react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { InventoryProvider } from './context/InventoryContext';
import { router } from './router';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 10_000, gcTime: 10_000 },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <InventoryProvider>
        <RouterProvider router={router} />
      </InventoryProvider>
    </QueryClientProvider>
  );
}
