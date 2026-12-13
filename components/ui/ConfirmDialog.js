"use client";

import Modal from "./Modal";
import Button from "./Button";

export default function ConfirmDialog({
	open,
	onClose,
	onConfirm,
	title = "Are you sure?",
	description,
	isLoading = false,
	confirmLabel = "Delete",
	confirmVariant = "danger",
	confirmDisabled = false,
	children,
}) {
	return (
		<Modal open={open} onClose={onClose} title={title} maxWidth="max-w-sm">
			{description && <p className="text-sm text-text-light">{description}</p>}
			{children && <div className="mt-4">{children}</div>}
			<div className="mt-6 flex justify-end gap-2">
				<Button variant="secondary" onClick={onClose} disabled={isLoading}>
					Cancel
				</Button>
				<Button variant={confirmVariant} onClick={onConfirm} isLoading={isLoading} disabled={confirmDisabled}>
					{confirmLabel}
				</Button>
			</div>
		</Modal>
	);
}
