export async function captureError<T>(
  world: { error?: unknown },
  action: () => Promise<T>,
): Promise<T | undefined> {
  try {
    return await action();
  } catch (error) {
    world.error = error;
    return undefined;
  }
}
