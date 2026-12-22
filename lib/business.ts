/*
  Your business details, printed on every invoice.
  PLACEHOLDERS: replace these with your real details before sending an invoice to anyone.
  Leave a line as "" to hide it.
*/
export const business = {
  name: "Your Business Name",
  contact: "Rob",
  email: "you@yourbusiness.co.za",
  phone: "",
  address: ["Street address", "Suburb, City, Postal code"],
  /** Shown under "How to pay". */
  bank: [
    "Bank: Your bank",
    "Account name: Your Business Name",
    "Account number: 000 000 0000",
    "Branch code: 000000",
  ],
  paymentNote: "Please use the invoice number as your payment reference.",
};
