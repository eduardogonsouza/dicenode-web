import { ApiError } from "@/api/http";

const BUSY_WAIT_MS = 4_000;
const BUSY_ATTEMPTS = 15;

export async function whenFree<T>(request: () => Promise<T>, attempts = BUSY_ATTEMPTS): Promise<T> {
  try {
    return await request();
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 429 || attempts <= 1) {
      throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, BUSY_WAIT_MS));
    return whenFree(request, attempts - 1);
  }
}
