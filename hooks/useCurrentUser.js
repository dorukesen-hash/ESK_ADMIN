"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";

export function useCurrentUser() {
	return useQuery({
		queryKey: ["currentUser"],
		queryFn: async () => {
			try {
				const { data } = await api.get("/user/user-details");
				return data.userObject;
			} catch (error) {
				// An expired access cookie is simply gone, so user-details answers 404
				// (not 401) and the interceptor never refreshes - try once here.
				if (error?.response?.status !== 404) throw error;
				await api.post("/auth/refresh-token");
				const { data } = await api.get("/user/user-details");
				return data.userObject;
			}
		},
		retry: false,
	});
}
