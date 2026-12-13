"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import FormField, { inputClass, selectClass, checkboxClass } from "@/components/ui/FormField";
import SearchInput from "@/components/ui/SearchInput";
import VariantPicker from "@/components/catalog/VariantPicker";
import { useCustomers } from "@/hooks/customers/useCustomers";
import { useCarriers } from "@/hooks/fulfillment/useCarriers";
import { useCreateManualOrder } from "@/hooks/orders/useOrders";
import { notifySuccess, notifyError } from "@/lib/toast";
import { lineTotal } from "@/lib/orderPayload";

const emptyAddress = { name: "", firstline: "", secondline: "", city: "", state: "", zip: "", phone: "", email: "" };

// Phone/email orders paid outside Stripe (wire, check, etc.) - skips the
// checkout/PaymentIntent path entirely. Billing and recipient both use the
// single address entered here (the common case for this kind of order);
// the backend accepts them independently if that's ever not enough.
export default function ManualOrderFormModal({ open, onClose }) {
	const { data: carriers = [] } = useCarriers();
	const [customerQuery, setCustomerQuery] = useState("");
	const { data: customerResults } = useCustomers({ search: customerQuery });
	const [selectedCustomer, setSelectedCustomer] = useState(null);
	const [newCustomer, setNewCustomer] = useState({ name: "", surname: "", email: "", phone: "" });
	const [useNewCustomer, setUseNewCustomer] = useState(false);

	const [address, setAddress] = useState(emptyAddress);
	const [items, setItems] = useState([]);
	const [carrierName, setCarrierName] = useState("");
	const [shippingPrice, setShippingPrice] = useState("0");
	const [isPaid, setIsPaid] = useState(true);
	const [paymentNote, setPaymentNote] = useState("");
	const [discountCode, setDiscountCode] = useState("");

	const createManualOrder = useCreateManualOrder();

	const reset = () => {
		setCustomerQuery("");
		setSelectedCustomer(null);
		setNewCustomer({ name: "", surname: "", email: "", phone: "" });
		setUseNewCustomer(false);
		setAddress(emptyAddress);
		setItems([]);
		setCarrierName("");
		setShippingPrice("0");
		setIsPaid(true);
		setPaymentNote("");
		setDiscountCode("");
	};

	const handleClose = () => {
		reset();
		onClose();
	};

	const addItem = (variant) => {
		setItems((prev) => [...prev, { variantId: variant.id, title: variant.title, sku: variant.sku, unitPrice: "", quantity: 1 }]);
	};

	const updateItem = (index, field, value) => {
		setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [field]: value } : it)));
	};

	const removeItem = (index) => {
		setItems((prev) => prev.filter((_, i) => i !== index));
	};

	const itemsTotal = items.reduce((sum, it) => sum + (lineTotal(it.unitPrice, it.quantity) ?? 0), 0);
	const total = itemsTotal + (parseFloat(shippingPrice) || 0);

	const handleSubmit = async () => {
		if (!useNewCustomer && !selectedCustomer) {
			notifyError("Select a customer or enter a new customer.");
			return;
		}
		if (useNewCustomer && !newCustomer.email) {
			notifyError("Email is required for a new customer.");
			return;
		}
		if (items.length === 0) {
			notifyError("Add at least one line item.");
			return;
		}
		if (items.some((it) => lineTotal(it.unitPrice, it.quantity) === null)) {
			notifyError("Enter a qty (at least 1) and a unit price (0 or more) for every line item.");
			return;
		}

		const addressPayload = {
			name: address.name,
			firstline: address.firstline,
			secondline: address.secondline,
			city: address.city,
			state: address.state,
			zip: address.zip,
			phone: address.phone,
			email: address.email,
		};

		try {
			await createManualOrder.mutateAsync({
				customerId: useNewCustomer ? undefined : selectedCustomer?.id,
				newCustomer: useNewCustomer ? newCustomer : undefined,
				recipient: addressPayload,
				billing: { ...addressPayload, firstname: address.name },
				shipping: { carrier: carrierName, price: parseFloat(shippingPrice) || 0 },
				items: items.map((it) => ({ variantId: it.variantId, price: lineTotal(it.unitPrice, it.quantity), quantity: parseInt(it.quantity, 10) })),
				isPaid,
				paymentNote,
				discountCode: discountCode.trim() || undefined,
			});
			notifySuccess("Order created.");
			handleClose();
		} catch (error) {
			notifyError(error?.response?.data?.message || "Couldn't create the order.");
		}
	};

	return (
		<Modal open={open} onClose={handleClose} title="New order (manual)" maxWidth="max-w-2xl">
			<div className="space-y-4">
				<div>
					<p className="mb-2 text-sm font-medium text-text-dark">Customer</p>
					{!useNewCustomer ? (
						<div className="space-y-2">
							{selectedCustomer ? (
								<div className="flex items-center justify-between border border-border-gray px-3 py-2 text-sm">
									<span>
										{selectedCustomer.name} {selectedCustomer.surname}{" "}
										<span className="text-text-light">({selectedCustomer.email})</span>
									</span>
									<button type="button" onClick={() => setSelectedCustomer(null)} className="text-text-light hover:text-text-dark" aria-label="Clear customer">
										✕
									</button>
								</div>
							) : (
								<>
									<SearchInput value={customerQuery} onChange={setCustomerQuery} placeholder="Search customers (name, email, phone)…" />
									{customerQuery.length > 1 && (
										<div className="mt-1 max-h-40 overflow-y-auto border border-border-gray bg-white shadow-custom">
											{(customerResults?.rows ?? []).map((c) => (
												<button
													key={c.id}
													type="button"
													onClick={() => {
														setSelectedCustomer(c);
														setCustomerQuery("");
													}}
													className="block w-full px-3 py-2 text-left text-sm hover:bg-custom-table-soft-blue"
												>
													{c.name} {c.surname} <span className="text-text-light">({c.email})</span>
												</button>
											))}
											{(customerResults?.rows ?? []).length === 0 && (
												<div className="px-3 py-2 text-sm text-text-light">No results</div>
											)}
										</div>
									)}
								</>
							)}
							<button type="button" onClick={() => setUseNewCustomer(true)} className="text-xs text-custom-blue hover:underline">
								Enter new customer
							</button>
						</div>
					) : (
						<div className="space-y-2">
							<div className="grid grid-cols-2 gap-2">
								<input placeholder="First name" value={newCustomer.name} onChange={(e) => setNewCustomer((p) => ({ ...p, name: e.target.value }))} className={inputClass} />
								<input placeholder="Last name" value={newCustomer.surname} onChange={(e) => setNewCustomer((p) => ({ ...p, surname: e.target.value }))} className={inputClass} />
								<input placeholder="Email" value={newCustomer.email} onChange={(e) => setNewCustomer((p) => ({ ...p, email: e.target.value }))} className={inputClass} />
								<input placeholder="Phone" value={newCustomer.phone} onChange={(e) => setNewCustomer((p) => ({ ...p, phone: e.target.value }))} className={inputClass} />
							</div>
							<button type="button" onClick={() => setUseNewCustomer(false)} className="text-xs text-custom-blue hover:underline">
								Select existing customer
							</button>
						</div>
					)}
				</div>

				<div>
					<p className="mb-2 text-sm font-medium text-text-dark">Shipping / billing address</p>
					<div className="grid grid-cols-2 gap-2">
						<input placeholder="Full name" value={address.name} onChange={(e) => setAddress((p) => ({ ...p, name: e.target.value }))} className={inputClass} />
						<input placeholder="Phone" value={address.phone} onChange={(e) => setAddress((p) => ({ ...p, phone: e.target.value }))} className={inputClass} />
						<input placeholder="Address line 1" value={address.firstline} onChange={(e) => setAddress((p) => ({ ...p, firstline: e.target.value }))} className={`${inputClass} col-span-2`} />
						<input placeholder="Address line 2" value={address.secondline} onChange={(e) => setAddress((p) => ({ ...p, secondline: e.target.value }))} className={`${inputClass} col-span-2`} />
						<input placeholder="City" value={address.city} onChange={(e) => setAddress((p) => ({ ...p, city: e.target.value }))} className={inputClass} />
						<input placeholder="State" value={address.state} onChange={(e) => setAddress((p) => ({ ...p, state: e.target.value }))} className={inputClass} />
						<input placeholder="ZIP code" value={address.zip} onChange={(e) => setAddress((p) => ({ ...p, zip: e.target.value }))} className={inputClass} />
					</div>
				</div>

				<div>
					<p className="mb-2 text-sm font-medium text-text-dark">Line items</p>
					<VariantPicker onSelect={addItem} excludeIds={items.map((i) => i.variantId)} placeholder="Search and add product…" />
					{items.length > 0 && (
						<table className="mt-2 w-full text-sm">
							<thead>
								<tr className="text-left text-xs text-text-light">
									<th className="font-normal"></th>
									<th className="font-normal">Qty</th>
									<th className="font-normal">Unit price ($)</th>
									<th className="font-normal" colSpan={2}></th>
								</tr>
							</thead>
							<tbody>
								{items.map((item, index) => (
									<tr key={index} className="border-b border-border-gray">
										<td className="py-2">
											{item.title} <span className="text-text-light">({item.sku})</span>
										</td>
										<td className="w-20 py-2">
											<input
												type="number"
												min="1"
												aria-label="Qty"
												value={item.quantity}
												onChange={(e) => updateItem(index, "quantity", e.target.value)}
												className={`${inputClass} w-full`}
											/>
										</td>
										<td className="w-28 py-2">
											<input
												type="number"
												step="any"
												min="0"
												placeholder="Unit price"
												title="Unit price"
												aria-label="Unit price ($)"
												value={item.unitPrice}
												onChange={(e) => updateItem(index, "unitPrice", e.target.value)}
												className={`${inputClass} w-full`}
											/>
										</td>
										<td className="w-24 py-2 text-right text-text-light">
											= ${(lineTotal(item.unitPrice, item.quantity) ?? 0).toFixed(2)}
										</td>
										<td className="w-8 py-2 text-right">
											<button type="button" onClick={() => removeItem(index)} className="text-text-light hover:text-red-600" aria-label="Remove line item">
												<Trash2 size={16} />
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					)}
				</div>

				<div className="grid grid-cols-2 gap-3">
					<FormField label="Carrier">
						<select value={carrierName} onChange={(e) => setCarrierName(e.target.value)} className={selectClass}>
							<option value="">Select…</option>
							{carriers.map((c) => (
								<option key={c.id} value={c.name}>
									{c.name}
								</option>
							))}
						</select>
					</FormField>
					<FormField label="Shipping cost">
						<input type="number" step="0.01" value={shippingPrice} onChange={(e) => setShippingPrice(e.target.value)} className={inputClass} />
					</FormField>
				</div>

				<label className="flex items-center gap-2 text-sm text-text-dark">
					<input type="checkbox" checked={isPaid} onChange={(e) => setIsPaid(e.target.checked)} className={checkboxClass} />
					Payment received
				</label>

				<FormField label="Payment note (e.g. wire transfer, check no.)">
					<input value={paymentNote} onChange={(e) => setPaymentNote(e.target.value)} className={inputClass} />
				</FormField>

				<FormField label="Discount code (optional)">
					<input
						value={discountCode}
						onChange={(e) => setDiscountCode(e.target.value)}
						placeholder="e.g. WELCOME10"
						className={inputClass}
					/>
				</FormField>

				<div className="flex items-center justify-between border-t border-border-gray pt-3">
					<span className="text-sm font-semibold text-text-dark">Total: ${total.toFixed(2)}</span>
					<div className="flex gap-2">
						<Button type="button" variant="secondary" onClick={handleClose}>
							Cancel
						</Button>
						<Button onClick={handleSubmit} isLoading={createManualOrder.isPending}>
							Create order
						</Button>
					</div>
				</div>
			</div>
		</Modal>
	);
}
