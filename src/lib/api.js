const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

class ApiClient {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.timeout = 15000; // 15 seconds
    this.retries = 2;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    const config = {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    // Add timeout using AbortController
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);
    config.signal = controller.signal;

    for (let attempt = 1; attempt <= this.retries; attempt++) {
      try {
        console.log(`🔗 API Request [${attempt}/${this.retries}]: ${options.method || 'GET'} ${url}`);
        
        const response = await fetch(url, config);
        clearTimeout(timeoutId);
        
        console.log(`📡 API Response: ${response.status} ${response.statusText}`);
        
        if (!response.ok) {
          let errorData;
          try {
            errorData = await response.json();
          } catch {
            errorData = { message: await response.text() || `HTTP ${response.status}` };
          }
          
          const error = new Error(errorData.message || `API Error: ${response.status} ${response.statusText}`);
          error.status = response.status;
          error.data = errorData;
          
          // Don't retry on client errors (4xx)
          if (response.status >= 400 && response.status < 500) {
            throw error;
          }
          
          // Retry on server errors (5xx) if not last attempt
          if (attempt < this.retries) {
            console.log(`⚠️ Retrying in ${attempt * 1000}ms...`);
            await new Promise(resolve => setTimeout(resolve, attempt * 1000));
            continue;
          }
          
          throw error;
        }

        // Handle successful response
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await response.json();
          console.log(`✅ API Success:`, { endpoint, status: response.status, hasData: !!data });
          return data;
        } else {
          const text = await response.text();
          console.log(`✅ API Success (text):`, { endpoint, status: response.status, length: text.length });
          return text;
        }
      } catch (error) {
        clearTimeout(timeoutId);
        
        if (error.name === 'AbortError') {
          console.error(`⏰ API Timeout for ${endpoint} (attempt ${attempt})`);
          if (attempt < this.retries) {
            continue;
          }
          throw new Error(`Request timeout for ${endpoint} after ${this.retries} attempts`);
        }
        
        if (attempt === this.retries) {
          console.error(`❌ API Request failed for ${endpoint} after ${this.retries} attempts:`, error);
          throw error;
        }
        
        console.log(`⚠️ Attempt ${attempt} failed, retrying...`);
        await new Promise(resolve => setTimeout(resolve, attempt * 1000));
      }
    }
  }

  // Health check for the backend
  async healthCheck() {
    try {
      const start = Date.now();
      const health = await this.request('/workflow/health');
      const responseTime = Date.now() - start;
      
      return { 
        status: 'healthy', 
        data: health,
        responseTime,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return { 
        status: 'unhealthy', 
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  async get(endpoint, headers = {}) {
    return this.request(endpoint, { method: 'GET', headers });
  }

  async post(endpoint, data, headers = {}) {
    return this.request(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
  }

  async put(endpoint, data, headers = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
    });
  }

  async delete(endpoint, headers = {}) {
    return this.request(endpoint, { method: 'DELETE', headers });
  }
}

export const apiClient = new ApiClient(); 