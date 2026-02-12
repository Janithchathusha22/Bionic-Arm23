export const apiRequest = async <T = unknown>(url: string, options: RequestInit = {}): Promise<T> => {
  try {
    const response = await fetch(url, options);    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
};
