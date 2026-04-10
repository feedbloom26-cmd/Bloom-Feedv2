export async function apiClient(endpoint, { body, ...customConfig } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  
  // Extract auth token if it exists in localStorage
  const token = localStorage.getItem('bloomfeed_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    method: body ? 'POST' : 'GET',
    ...customConfig,
    headers: {
      ...headers,
      ...customConfig.headers,
    },
  };
  
  if (body) {
    config.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(`/api/${endpoint}`, config);
    
    // Attempt to parse JSON, fallback to text if fails
    let data;
    try {
      data = await response.json();
    } catch (e) {
      data = { message: await response.text() };
    }

    if (!response.ok) {
      throw new Error(data.message || `API error: ${response.status}`);
    }
    
    return data;
  } catch (error) {
    console.error(`API Error on /api/${endpoint}:`, error.message);
    throw error;
  }
}
