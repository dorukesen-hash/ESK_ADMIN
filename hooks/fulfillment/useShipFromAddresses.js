"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

const KEY = ["ship-from"];

export function useShipFromAddresses() {
	return useQuery({
		queryKey: KEY,
		queryFn: async () => {
			const { data } = await api.get("/admin/ship-from");
			return data ?? [];
		},
	});
}

function useShipFromMutation(mutationFn) {
	const queryClient = useQueryClient();
	return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }) });
}

export const useCreateShipFrom = () => useShipFromMutation((payload) => api.post("/admin/ship-from", payload));
export const useUpdateShipFrom = () =>
	useShipFromMutation(({ id, ...payload }) => api.put(`/admin/ship-from/${id}`, payload));
export const useSetDefaultShipFrom = () => useShipFromMutation((id) => api.post(`/admin/ship-from/${id}/default`));
export const useDeleteShipFrom = () => useShipFromMutation((id) => api.delete(`/admin/ship-from/${id}`));
