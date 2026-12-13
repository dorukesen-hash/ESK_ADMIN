"use client";

import { useEffect, useState } from "react";
import { Save, Trash2, Undo2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import FormField, { selectClass, inputClass, textareaClass } from "@/components/ui/FormField";
import VariantPicker from "@/components/catalog/VariantPicker";
import {
	useOrder,
	useUpdateOrder,
	useUpdateOrderStatus,
	useCompleteOrder,
	useUpdateOrderItemTracking,
	useUpdateOrderItems,
	useRefundOrder,
	useRefundOrderItem,
	useResendOrderConfirmation,
	useOrderAuditLog,
} from "@/hooks/orders/useOrders";
import { useOrderStatusList } from "@/hooks/orders/useOrderStatuses";
import { useCarriers } from "@/hooks/fulfillment/useCarriers";
import { useShipmentStatuses } from "@/hooks/fulfillment/useShipments";
import { notifySuccess, notifyError } from "@/lib/toast";
import { lineTotal, unitPrice, itemRefundAmount } from "@/lib/orderPayload";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const REFUNDED_STATUS_ID = 6;
const CANCELLED_STATUS_ID = 5;

const AUDIT_ACTION_LABELS = {
	status_change: "Status change",
	refund: "Refund",
	items_edit: "Line items edited",
	manual_create: "Manual order created",
	email_sent: "Confirmation email",
	email_failed: "Email failed",
	price_mismatch: "Price mismatch",
	item_refund: "Line item refund",
};

function formatAuditUser(user) {
	if (!user) return "System";
	const name = `${user.name ?? ""} ${user.surname ?? ""}`.trim();
	return name || user.email || "System";
}

export default function OrderDetailModal({ orderId, onClose }) {
	const { data: order, isLoading, isFetching, refetch } = useOrder(orderId);
	const { data: statuses = [] } = useOrderStatusList();
	const { data: carriers = [] } = useCarriers();
	const { data: shipmentStatuses = [] } = useShipmentStatuses();

	const updateStatus = useUpdateOrderStatus();
	const completeOrder = useCompleteOrder();
	const updateItemNote = useUpdateOrderItemTracking();
	const updateItems = useUpdateOrderItems();
	const updateOrder = useUpdateOrder();
	const refundOrder = useRefundOrder();
	const refundOrderItem = useRefundOrderItem();
	const resendConfirmation = useResendOrderConfirmation();
	const { data: auditLog = [] } = useOrderAuditLog(orderId);

	const [statusId, setStatusId] = useState("");
	const [showComplete, setShowComplete] = useState(false);
	const [confirmingRefund, setConfirmingRefund] = useState(false);
	const [refundAmount, setRefundAmount] = useState("");
	const [carrierId, setCarrierId] = useState("");
	const [trackingNumber, setTrackingNumber] = useState("");
	const [shipmentstatusId, setShipmentstatusId] = useState("");
	const [itemNotes, setItemNotes] = useState({});
	const [itemRefundQty, setItemRefundQty] = useState({});
	const [editableItems, setEditableItems] = useState([]);
	const [showAddressEdit, setShowAddressEdit] = useState(false);
	const [shippingForm, setShippingForm] = useState({});
	const [billingForm, setBillingForm] = useState({});
	const [adminNote, setAdminNote] = useState("");
	const [seededId, setSeededId] = useState(null);
	const [refundError, setRefundError] = useState("");
	const [refundingItemId, setRefundingItemId] = useState(null);

	const seedItems = (source) => {
		const notes = {};
		(source.orderitems ?? []).forEach((item) => {
			notes[item.id] = item.note ?? "";
		});
		setItemNotes(notes);
		setEditableItems(
			(source.orderitems ?? []).map((item) => ({
				id: item.id,
				title: item.title,
				code: item.code,
				unitPrice: unitPrice(item.price, item.quantity),
				quantity: item.quantity,
			}))
		);
	};

	useEffect(() => {
		if (!orderId) setSeededId(null);
	}, [orderId]);

	useEffect(() => {
		if (order) setStatusId(order.orderstatusId ? String(order.orderstatusId) : "");
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [order?.id, order?.orderstatusId]);

	// Seeds the drafts once per opened order, from fresh (not cached) data -
	// a later background refetch must not wipe what staff is typing.
	useEffect(() => {
		if (order && !isFetching && seededId !== order.id) {
			setSeededId(order.id);
			setTrackingNumber(order.trackingNumber ?? "");
			seedItems(order);

			setShippingForm({
				name: order.name ?? "",
				firstline: order.firstline ?? "",
				secondline: order.secondline ?? "",
				email: order.email ?? "",
				phone: order.phone ?? "",
				city: order.city ?? "",
				state: order.state ?? "",
				zip: order.zip ?? "",
			});
			setBillingForm({
				id: order.billing?.id,
				name: order.billing?.name ?? "",
				firstline: order.billing?.firstline ?? "",
				secondline: order.billing?.secondline ?? "",
				phone: order.billing?.phone ?? "",
				city: order.billing?.city ?? "",
				state: order.billing?.state ?? "",
				zip: order.billing?.zip ?? "",
				email: order.billing?.extra_informations?.email ?? "",
			});
			setAdminNote(order.extra_informations?.adminNote ?? "");
		}
	}, [order, isFetching, seededId]);

	if (!orderId) return null;

	const handleStatusSave = async () => {
		if (!statusId) return;
		try {
			await updateStatus.mutateAsync({ orderId, orderStatusId: Number(statusId) });
			notifySuccess("Status updated.");
		} catch (error) {
			notifyError(error?.response?.data?.message || "Couldn't update.");
		}
	};

	const handleComplete = async () => {
		if (!carrierId || !trackingNumber) return;
		try {
			await completeOrder.mutateAsync({
				orderId,
				carrierId: Number(carrierId),
				trackingNumber,
				shipmentstatusId: shipmentstatusId ? Number(shipmentstatusId) : null,
			});
			notifySuccess("Order completed.");
			setShowComplete(false);
		} catch (error) {
			notifyError(error?.response?.data?.message || "Couldn't complete the order.");
		}
	};

	const handleSaveAddress = async () => {
		try {
			await updateOrder.mutateAsync({
				id: orderId,
				shippingAddress: shippingForm,
				billingAddress: {
					id: billingForm.id,
					name: billingForm.name,
					firstline: billingForm.firstline,
					secondline: billingForm.secondline,
					phone: billingForm.phone,
					city: billingForm.city,
					state: billingForm.state,
					zip: billingForm.zip,
					extra_informations: { email: billingForm.email },
				},
				adminNote,
			});
			notifySuccess("Addresses updated.");
			setShowAddressEdit(false);
		} catch (error) {
			notifyError(error?.response?.data?.message || "Couldn't update.");
		}
	};

	const handleSaveItemNote = async (itemId) => {
		try {
			await updateItemNote.mutateAsync({ orderItemId: itemId, note: itemNotes[itemId] ?? "" });
			notifySuccess("Note saved.");
		} catch (error) {
			notifyError(error?.response?.data?.message || "Couldn't save the note.");
		}
	};

	// Refunded quantity for an item comes from the ORIGINAL order data
	// (order.orderitems), not editableItems - refunds never change quantity/
	// price on the item itself, so this is always sourced independently.
	const getItemRefundInfo = (itemId) => {
		const original = order?.orderitems?.find((oi) => oi.id === itemId);
		const refunds = original?.order_item_refunds ?? [];
		const refundedQty = refunds.reduce((sum, r) => sum + r.quantity, 0);
		return { refundedQty, originalQty: original?.quantity ?? 0 };
	};

	const askRefundItem = (itemId) => {
		const qty = parseInt(itemRefundQty[itemId], 10);
		const { refundedQty, originalQty } = getItemRefundInfo(itemId);
		if (!(qty > 0) || qty > originalQty - refundedQty) {
			notifyError(`Refund qty must be between 1 and ${originalQty - refundedQty}.`);
			return;
		}
		setRefundingItemId(itemId);
	};

	const handleRefundItem = async () => {
		const itemId = refundingItemId;
		try {
			await refundOrderItem.mutateAsync({ orderId, itemId, quantity: parseInt(itemRefundQty[itemId], 10) });
			notifySuccess("Line item refunded.");
			setItemRefundQty((prev) => ({ ...prev, [itemId]: "" }));
			setRefundingItemId(null);
		} catch (error) {
			notifyError(error?.response?.data?.message || "Refund failed.");
		}
	};

	const refundMax = Number(order?.amountRemaining ?? order?.price ?? 0);
	const refundValue = Number(refundAmount);
	const isRefundValid = refundValue > 0 && refundValue <= refundMax;

	const handleRefund = async () => {
		if (!isRefundValid) return;
		setRefundError("");
		try {
			const res = await refundOrder.mutateAsync({ orderId, amount: refundValue });
			notifySuccess(
				res.data?.isFullyRefunded
					? "Order fully refunded."
					: `Partial refund of $${Number(res.data?.amountRefunded ?? 0).toFixed(2)} issued.`
			);
			setConfirmingRefund(false);
		} catch (error) {
			setRefundError(error?.response?.data?.message || "Refund failed.");
		}
	};

	const updateEditableItem = (index, field, value) => {
		setEditableItems((prev) => prev.map((it, i) => (i === index ? { ...it, [field]: value } : it)));
	};

	const removeEditableItem = (index) => {
		setEditableItems((prev) => prev.filter((_, i) => i !== index));
	};

	const addEditableItem = (variant) => {
		setEditableItems((prev) => [...prev, { variantId: variant.id, title: variant.title, code: variant.sku, unitPrice: "", quantity: 1 }]);
	};

	const handleSaveItems = async () => {
		if (editableItems.some((it) => lineTotal(it.unitPrice, it.quantity) === null)) {
			notifyError("Enter a qty (at least 1) and a unit price (0 or more) for every line item.");
			return;
		}
		try {
			await updateItems.mutateAsync({
				orderId,
				items: editableItems.map((it) => ({
					id: it.id,
					variantId: it.variantId,
					title: it.title,
					price: lineTotal(it.unitPrice, it.quantity),
					quantity: parseInt(it.quantity, 10),
				})),
			});
			notifySuccess("Line items updated.");
			// New lines only get their id (notes, per-item refund) from the server.
			const { data: saved } = await refetch();
			if (saved) seedItems(saved);
		} catch (error) {
			notifyError(error?.response?.data?.message || "Couldn't update line items.");
		}
	};

	const handleResend = async () => {
		try {
			await resendConfirmation.mutateAsync(orderId);
			notifySuccess("Order confirmation email resent.");
		} catch (error) {
			notifyError(error?.response?.data?.message || "Couldn't send the email.");
		}
	};

	const refundingItem = order?.orderitems?.find((oi) => oi.id === refundingItemId);
	const refundingQty = parseInt(itemRefundQty[refundingItemId], 10) || 0;

	const statusName = (id) => statuses.find((s) => String(s.id) === String(id))?.name ?? `#${id}`;
	const formatAuditValue = (entry, value) => {
		if (value === null || value === undefined) return "-";
		return entry.field === "orderstatusId" ? statusName(value) : value;
	};
	// Every logOrderChange call already stores the real detail (refund
	// amount + Stripe refund id, old/new total, manual-order note) in
	// oldValue/newValue - only status_change was ever actually rendered here,
	// so a refund's amount was silently logged but invisible in the UI.
	const formatAuditDetail = (entry) => {
		if (entry.action === "status_change") {
			return `${formatAuditValue(entry, entry.oldValue)} -> ${formatAuditValue(entry, entry.newValue)}`;
		}
		if (entry.action === "items_edit") {
			return `$${Number(entry.oldValue ?? 0).toFixed(2)} -> $${Number(entry.newValue ?? 0).toFixed(2)}`;
		}
		if (entry.newValue) {
			return entry.newValue;
		}
		return null;
	};

	return (
		<Modal
			open={Boolean(orderId)}
			onClose={onClose}
			title={order ? `Order #${order.orderNumber}` : "Order"}
			maxWidth="max-w-6xl"
		>
			{isLoading || !order || seededId !== order.id ? (
				<p className="text-sm text-text-light">Loading…</p>
			) : (
				<div className="max-h-[80vh] space-y-6 overflow-y-auto pr-1">
					<div className="grid grid-cols-1 gap-4 text-sm tablet:grid-cols-3">
						<div>
							<p className="text-text-light">Customer</p>
							<p className="text-text-dark">
								{order.customer?.name} {order.customer?.surname}
							</p>
							<p className="text-text-light">{order.customer?.email}</p>
						</div>
						<div>
							<div className="flex items-center justify-between">
								<p className="text-text-light">Shipping address</p>
								<button
									type="button"
									onClick={() => setShowAddressEdit((v) => !v)}
									className="text-xs text-custom-blue hover:underline"
								>
									{showAddressEdit ? "Close" : "Edit"}
								</button>
							</div>
							<p className="text-text-dark">
								{order.firstline} {order.secondline}
							</p>
							<p className="text-text-dark">
								{order.city}, {order.state} {order.zip}
							</p>
						</div>
						<div>
							<p className="text-text-light">Order info</p>
							<p className="text-text-dark">{order.orderstatus?.name ?? "-"}</p>
							<p className="text-text-light">
								{order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-US") : "-"}
								{order.trackingNumber ? ` · Tracking: ${order.trackingNumber}` : ""}
							</p>
						</div>
						<div>
							<p className="text-text-light">Payment</p>
							<p className="text-text-dark">
								${Number(order.price ?? 0).toFixed(2)}{" "}
								<span className={order.isPaid ? "text-green-600" : "text-red-500"}>
									({order.isPaid ? "Paid" : "Unpaid"})
								</span>
							</p>
							{order.amountRefunded > 0 && (
								<p className="text-text-light">
									Refunded: <span className="text-red-500">${Number(order.amountRefunded).toFixed(2)}</span>
									{" · "}Remaining: ${Number(order.amountRemaining ?? 0).toFixed(2)}
								</p>
							)}
							{(order.amountRefunded > 0 || order.orderstatusId === REFUNDED_STATUS_ID) && (
								<p className="text-xs text-amber-600">
									Reminder: Refunds do not put stock back. If the goods came back, update the stock quantity by hand.
								</p>
							)}
							{order.discount_code && (
								<p className="text-text-light">
									Discount: {order.discount_code.code} (-${Number(order.discountAmount ?? 0).toFixed(2)})
								</p>
							)}
							<p className="text-text-light">
								{order.transactions?.[0]
									? `Payment: ${order.transactions[0].payment_method || "-"} · ${order.transactions[0].payment_id || "-"}`
									: "Payment: Manual (outside Stripe)"}
							</p>
						</div>
						<div>
							<p className="text-text-light">Shipping</p>
							<p className="text-text-dark">{order.shipment?.carrier?.name ?? "-"}</p>
							<p className="text-text-light">
								Cost: ${Number(order.shipment?.totalPrice ?? 0).toFixed(2)}
								{order.shipment?.totalWeight ? ` · ${order.shipment.totalWeight} lb` : ""}
								{order.shipment?.totalDeci ? ` · Dim. weight ${order.shipment.totalDeci}` : ""}
							</p>
						</div>
					</div>

					{showAddressEdit && (
						<div className="space-y-4 bg-custom-table-soft-blue p-4">
						<div className="grid grid-cols-1 gap-6 tablet:grid-cols-2">
							<div>
								<p className="mb-2 text-sm font-medium text-text-dark">Shipping address</p>
								<div className="grid grid-cols-2 gap-3">
									<FormField label="Full name">
										<input
											value={shippingForm.name ?? ""}
											onChange={(e) => setShippingForm((f) => ({ ...f, name: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="Email">
										<input
											value={shippingForm.email ?? ""}
											onChange={(e) => setShippingForm((f) => ({ ...f, email: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="Phone">
										<input
											value={shippingForm.phone ?? ""}
											onChange={(e) => setShippingForm((f) => ({ ...f, phone: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="Address line 1">
										<input
											value={shippingForm.firstline ?? ""}
											onChange={(e) => setShippingForm((f) => ({ ...f, firstline: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="Address line 2">
										<input
											value={shippingForm.secondline ?? ""}
											onChange={(e) => setShippingForm((f) => ({ ...f, secondline: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="City">
										<input
											value={shippingForm.city ?? ""}
											onChange={(e) => setShippingForm((f) => ({ ...f, city: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="State">
										<input
											value={shippingForm.state ?? ""}
											onChange={(e) => setShippingForm((f) => ({ ...f, state: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="ZIP code">
										<input
											value={shippingForm.zip ?? ""}
											onChange={(e) => setShippingForm((f) => ({ ...f, zip: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
								</div>
							</div>

							<div>
								<p className="mb-2 text-sm font-medium text-text-dark">Billing address</p>
								<div className="grid grid-cols-2 gap-3">
									<FormField label="Full name">
										<input
											value={billingForm.name ?? ""}
											onChange={(e) => setBillingForm((f) => ({ ...f, name: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="Email">
										<input
											value={billingForm.email ?? ""}
											onChange={(e) => setBillingForm((f) => ({ ...f, email: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="Phone">
										<input
											value={billingForm.phone ?? ""}
											onChange={(e) => setBillingForm((f) => ({ ...f, phone: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="Address line 1">
										<input
											value={billingForm.firstline ?? ""}
											onChange={(e) => setBillingForm((f) => ({ ...f, firstline: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="Address line 2">
										<input
											value={billingForm.secondline ?? ""}
											onChange={(e) => setBillingForm((f) => ({ ...f, secondline: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="City">
										<input
											value={billingForm.city ?? ""}
											onChange={(e) => setBillingForm((f) => ({ ...f, city: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="State">
										<input
											value={billingForm.state ?? ""}
											onChange={(e) => setBillingForm((f) => ({ ...f, state: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
									<FormField label="ZIP code">
										<input
											value={billingForm.zip ?? ""}
											onChange={(e) => setBillingForm((f) => ({ ...f, zip: e.target.value }))}
											className={inputClass}
										/>
									</FormField>
								</div>
							</div>
						</div>

						<FormField label="Admin note">
								<textarea
									value={adminNote}
									onChange={(e) => setAdminNote(e.target.value)}
									rows={2}
									className={textareaClass}
								/>
							</FormField>

							<div className="flex justify-end">
								<Button onClick={handleSaveAddress} isLoading={updateOrder.isPending}>
									Save addresses
								</Button>
							</div>
						</div>
					)}

					<div>
						<p className="mb-2 text-sm font-medium text-text-dark">Line items</p>
						<div className="space-y-3">
							{editableItems.map((item, index) => (
								<div
									key={item.id ?? `new-${index}`}
									className="flex items-start justify-between gap-4 border-b border-border-gray pb-3"
								>
									<div className="flex-1 text-sm">
										<p className="text-text-dark">
											{item.title} <span className="text-text-light">({item.code})</span>
										</p>
										<div className="mt-1 flex items-end gap-2">
											<label className="w-16 text-xs text-text-light">
												Qty
												<input
													type="number"
													min="1"
													value={item.quantity}
													onChange={(e) => updateEditableItem(index, "quantity", e.target.value)}
													className={`${inputClass} mt-1`}
												/>
											</label>
											<span className="py-2 text-text-light">×</span>
											<label className="w-28 text-xs text-text-light">
												Unit price ($)
												<input
													type="number"
													step="any"
													min="0"
													placeholder="Unit price"
													title="Unit price"
													value={item.unitPrice}
													onChange={(e) => updateEditableItem(index, "unitPrice", e.target.value)}
													className={`${inputClass} mt-1`}
												/>
											</label>
											<span className="py-2 text-text-light">
												= ${(lineTotal(item.unitPrice, item.quantity) ?? 0).toFixed(2)}
											</span>
											<button
												type="button"
												onClick={() => removeEditableItem(index)}
												className="text-text-light hover:text-red-600"
											>
												<Trash2 size={14} />
											</button>
										</div>
										{item.id && (
											<div className="mt-2 flex items-start gap-2">
												<textarea
													value={itemNotes[item.id] ?? ""}
													onChange={(e) =>
														setItemNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
													}
													rows={1}
													placeholder="Note…"
													className={`${textareaClass} text-xs`}
												/>
												<button
													type="button"
													onClick={() => handleSaveItemNote(item.id)}
													className="text-text-light hover:text-custom-blue"
												>
													<Save size={16} />
												</button>
											</div>
										)}
										{item.id && (() => {
											const { refundedQty, originalQty } = getItemRefundInfo(item.id);
											const remaining = originalQty - refundedQty;
											return (
												<div className="mt-2 flex items-center gap-2">
													{refundedQty > 0 && (
														<span className="text-xs text-red-500">{refundedQty} refunded</span>
													)}
													{remaining > 0 && (
														<>
															<input
																type="number"
																min="1"
																max={remaining}
																placeholder={`max ${remaining}`}
																value={itemRefundQty[item.id] ?? ""}
																onChange={(e) =>
																	setItemRefundQty((prev) => ({ ...prev, [item.id]: e.target.value }))
																}
																className={`${inputClass} w-20 text-xs`}
															/>
															<button
																type="button"
																onClick={() => askRefundItem(item.id)}
																disabled={refundOrderItem.isPending}
																className="text-text-light hover:text-red-600"
																title="Refund this line item"
																aria-label="Refund this line item"
															>
																<Undo2 size={14} />
															</button>
														</>
													)}
												</div>
											);
										})()}
									</div>
								</div>
							))}
						</div>
						<div className="mt-3">
							<VariantPicker onSelect={addEditableItem} placeholder="Add product…" />
						</div>
						<div className="mt-3 flex items-center justify-between">
							<p className="text-xs text-text-light">
								Line item changes do not update the Stripe payment. If the total changes, refund or charge the
								difference by hand.
							</p>
							<Button onClick={handleSaveItems} isLoading={updateItems.isPending}>
								Save line items
							</Button>
						</div>
					</div>

					<div className="flex flex-wrap items-end gap-4 border-t border-border-gray pt-4">
						<FormField label="Status">
							<select value={statusId} onChange={(e) => setStatusId(e.target.value)} className={selectClass}>
								{/* Refunded is only ever set by the refund actions - listed just to show the current value. */}
								{statuses
									.filter((s) => s.id !== REFUNDED_STATUS_ID || order.orderstatusId === REFUNDED_STATUS_ID)
									.map((s) => {
									const isCancelledLocked =
										s.id === CANCELLED_STATUS_ID && order.isPaid && order.orderstatusId !== REFUNDED_STATUS_ID;
									return (
										<option
											key={s.id}
											value={s.id}
											disabled={isCancelledLocked}
											title={isCancelledLocked ? "Paid order. Refund it first." : undefined}
										>
											{s.name}
											{isCancelledLocked ? " (refund first)" : ""}
										</option>
									);
								})}
							</select>
						</FormField>
						<Button
							onClick={handleStatusSave}
							isLoading={updateStatus.isPending}
							disabled={!statusId || Number(statusId) === order.orderstatusId}
						>
							Save status
						</Button>

						{![3, CANCELLED_STATUS_ID, REFUNDED_STATUS_ID].includes(order.orderstatusId) && (
							<Button
								variant="secondary"
								onClick={() => {
									if (!showComplete) {
										const shipped = shipmentStatuses.find((s) => s.name === "Shipped");
										if (shipped) setShipmentstatusId(String(shipped.id));
									}
									setShowComplete((v) => !v);
								}}
							>
								Complete order
							</Button>
						)}

						{order.isPaid && order.orderstatusId !== REFUNDED_STATUS_ID && (
							<Button
								variant="danger"
								onClick={() => {
									// Prefill with what's ACTUALLY left to refund (order.amountRemaining,
									// computed fresh from Stripe), not the original order total - after a
									// prior partial refund the full price would be wrong and dangerous
									// to suggest by default.
									setRefundAmount(order.amountRemaining ?? order.price ?? "");
									setRefundError("");
									setConfirmingRefund(true);
								}}
								isLoading={refundOrder.isPending}
							>
								Refund
							</Button>
						)}

						<div className="flex flex-col">
							{order.invoice && (
								<span className="text-xs text-text-light">
									{order.invoice.documentNumber} · {new Date(order.invoice.issueDate).toLocaleDateString("en-US")}
								</span>
							)}
							<a
								href={`${API_URL}/invoices/pdf/${order.id}`}
								target="_blank"
								rel="noreferrer"
								className="text-sm text-custom-blue hover:underline"
							>
								Invoice PDF
							</a>
						</div>

						<a
							href={`${API_URL}/invoices/packing-slip/${order.id}`}
							target="_blank"
							rel="noreferrer"
							className="text-sm text-custom-blue hover:underline"
						>
							Print packing slip
						</a>

						<button
							type="button"
							onClick={handleResend}
							disabled={resendConfirmation.isPending}
							className="text-sm text-custom-blue hover:underline disabled:opacity-50"
						>
							Resend email
						</button>
					</div>

					{showComplete && (
						<div className="flex flex-wrap items-end gap-4 bg-custom-table-soft-blue p-4">
							<FormField label="Carrier">
								<select value={carrierId} onChange={(e) => setCarrierId(e.target.value)} className={selectClass}>
									<option value="">Select…</option>
									{carriers.map((c) => (
										<option key={c.id} value={c.id}>
											{c.name}
										</option>
									))}
								</select>
							</FormField>
							<FormField label="Tracking number">
								<input
									value={trackingNumber}
									onChange={(e) => setTrackingNumber(e.target.value)}
									className={inputClass}
								/>
							</FormField>
							<FormField label="Shipping status">
								<select
									value={shipmentstatusId}
									onChange={(e) => setShipmentstatusId(e.target.value)}
									className={selectClass}
								>
									<option value="">Not set</option>
									{shipmentStatuses.map((s) => (
										<option key={s.id} value={s.id}>
											{s.name}
										</option>
									))}
								</select>
							</FormField>
							<Button
								onClick={handleComplete}
								isLoading={completeOrder.isPending}
								disabled={!carrierId || !trackingNumber}
							>
								Confirm
							</Button>
						</div>
					)}

					{auditLog.length > 0 && (
						<div className="border-t border-border-gray pt-4">
							<p className="mb-2 text-sm font-medium text-text-dark">Order history</p>
							<div className="space-y-1 text-xs">
								{auditLog.map((entry) => (
									<div key={entry.id} className="flex items-center justify-between text-text-light">
										<span>
											{AUDIT_ACTION_LABELS[entry.action] ?? entry.action}
											{formatAuditDetail(entry) && <>: {formatAuditDetail(entry)}</>}
											{" · "}
											{formatAuditUser(entry.actor)}
										</span>
										<span>{new Date(entry.createdAt).toLocaleString("en-US")}</span>
									</div>
								))}
							</div>
						</div>
					)}
				</div>
			)}

			<ConfirmDialog
				open={confirmingRefund}
				onClose={() => setConfirmingRefund(false)}
				onConfirm={handleRefund}
				title="Refund order"
				description="This amount will be refunded through Stripe. A full refund sets the status to 'Refunded'; a partial refund does not change the status. This can't be undone. Refunds do not put stock back. If the goods came back, update the stock quantity by hand."
				confirmLabel={isRefundValid ? `Refund $${refundValue.toFixed(2)}` : "Refund"}
				confirmVariant="danger"
				confirmDisabled={!isRefundValid}
				isLoading={refundOrder.isPending}
			>
				<FormField label={`Refund amount ($), max $${refundMax.toFixed(2)}`}>
					<input
						type="number"
						step="0.01"
						min="0.01"
						max={refundMax}
						value={refundAmount}
						onChange={(e) => setRefundAmount(e.target.value)}
						className={inputClass}
					/>
				</FormField>
				{refundError && <p className="mt-2 text-sm text-red-600">{refundError}</p>}
			</ConfirmDialog>

			<ConfirmDialog
				open={Boolean(refundingItem)}
				onClose={() => setRefundingItemId(null)}
				onConfirm={handleRefundItem}
				title="Refund line item"
				description={
					refundingItem
						? `$${itemRefundAmount(refundingItem, refundingQty, order.orderitems, order.discountAmount).toFixed(2)} will be refunded for ${refundingQty} × "${refundingItem.title}". This can't be undone. Refunds do not put stock back. If the goods came back, update the stock quantity by hand.`
						: undefined
				}
				confirmLabel="Refund"
				confirmVariant="danger"
				isLoading={refundOrderItem.isPending}
			/>
		</Modal>
	);
}
