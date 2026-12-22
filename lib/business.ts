/*
  Your business details, printed on every invoice.
  PLACEHOLDERS in [square brackets]: replace them with your real details before sending an invoice
  to anyone (best done once login is in, as the app is open to anyone with the link until then).
  Leave a value as "" to hide it.
*/
export const business = {
  name: "Rob Inglis",
  /** One line under your name, top right. */
  address: "[Street address], [Suburb], [City], [Code]",
  phone: "[Phone number]",
  email: "[Business email]",
  /** Shown under "Payment by EFT". The invoice number is added as the reference. */
  bank: [
    { label: "Bank", value: "[Bank name]" },
    { label: "Account name", value: "Rob Inglis" },
    { label: "Account number", value: "[000 000 0000]" },
    { label: "Branch code", value: "[000000]" },
  ],
  /** Shown under "Terms", in smaller grey text, after the due date line. */
  fraudNote:
    "Our bank details do not change by email. If you receive a message saying they have, please phone before you pay.",
  thanks: "Thank you for your business.",
};
