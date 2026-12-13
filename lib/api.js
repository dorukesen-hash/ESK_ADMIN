import axios from "axios";

const api = axios.create({
	baseURL: process.env.NEXT_PUBLIC_API_URL,
	withCredentials: true,
});

// Queues concurrent requests while a refresh is in flight instead of letting
// them reject independently (the gap in ESK_FE's hooks/Api.js interceptor).
const REFRESH_URL = "/auth/refresh-token";
let isRefreshing = false;
let pendingQueue = [];

const flushQueue = (error) => {
	pendingQueue.forEach(({ resolve, reject }) => (error ? reject(error) : resolve()));
	pendingQueue = [];
};

api.interceptors.response.use(
	(response) => response,
	async (error) => {
		const { config, response } = error;

		// The refresh call itself must never wait on a refresh - it would queue behind itself forever.
		if (!config || response?.status !== 401 || config._retry || config.url === REFRESH_URL) {
			return Promise.reject(error);
		}

		if (isRefreshing) {
			return new Promise((resolve, reject) => {
				pendingQueue.push({ resolve, reject });
			}).then(() => api(config));
		}

		config._retry = true;
		isRefreshing = true;

		try {
			await api.post(REFRESH_URL);
			flushQueue(null);
			return api(config);
		} catch (refreshError) {
			flushQueue(refreshError);
			if (typeof window !== "undefined" && window.location.pathname !== "/login") {
				window.location.assign("/login");
			}
			return Promise.reject(refreshError);
		} finally {
			isRefreshing = false;
		}
	}
);

export default api;
