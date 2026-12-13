"use client";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { useMarkClaimRead } from "@/hooks/customers/useClaims";
import { notifySuccess, notifyError } from "@/lib/toast";

export default function ClaimDetailModal({ claim, onClose }) {
	const markRead = useMarkClaimRead();

	if (!claim) return null;

	const handleMarkRead = async () => {
		try {
			await markRead.mutateAsync(claim.id);
			notifySuccess("Marked as read.");
		} catch (error) {
			notifyError(error?.response?.data?.message || "Something went wrong.");
		}
	};

	return (
		<Modal open={Boolean(claim)} onClose={onClose} title="Claim Details">
			<div className="space-y-3 text-sm">
				<div>
					<p className="text-text-light">Contact</p>
					<p className="text-text-dark">
						{claim.contactName} — {claim.email}
					</p>
				</div>
				<div>
					<p className="text-text-light">Company</p>
					<p className="text-text-dark">{claim.companyName || "-"}</p>
				</div>
				<div>
					<p className="text-text-light">Order No.</p>
					<p className="text-text-dark">{claim.orderNo || "-"}</p>
				</div>
				<div>
					<p className="text-text-light">Description</p>
					<p className="whitespace-pre-wrap text-text-dark">{claim.description || "-"}</p>
				</div>
				<div>
					<p className="text-text-light">Submitted by</p>
					<p className="text-text-dark">
						{claim.user?.name} {claim.user?.email ? `(${claim.user.email})` : ""}
					</p>
				</div>
			</div>

			<div className="mt-6 flex justify-end gap-2">
				<Button type="button" variant="secondary" onClick={onClose}>
					Close
				</Button>
				{!claim.read && (
					<Button onClick={handleMarkRead} isLoading={markRead.isPending}>
						Mark as Read
					</Button>
				)}
			</div>
		</Modal>
	);
}
