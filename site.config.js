/* Everything the owner may need to change lives here. */
window.SITE = {
  price: 798000,
  assumableRate: null,           // was 4.875; numeric loan terms off the public site pending broker/servicer review (Kahi + Astra, Dec 14)

  // Today's average 30-year fixed rate (Freddie Mac PMMS). Update weekly-ish.
  marketRate: null,          // was 7.21 (Nov 25); comparison removed Dec 13 (stale, review)             // Freddie Mac PMMS 30-yr fixed
  marketRateDate: "Nov 25, 2026",

  // Round amount financed for the public savings example. No down payment figure anywhere public (Kahi, Dec 12 2026); loan balance stays off the site.
  exampleFinanced: 0,             // was 700000; example removed Dec 14 (implied a cash figure)

  // Seller credit at closing for buyers represented by the preferred brokerage.
  buyerBonus: {
    enabled: true,
    amountText: "$1,000",
  },

  // Contact form delivery. Free Web3Forms access key tied to the house email.
  web3formsKey: "ebda5fcd-73cc-429d-9e97-d25fcb842750",

  mlsNumber: "735417",          // Big Island MLS (Hawaii Information Service), live Nov 28 2026
  mlsNumberOahu: "202622611",   // HiCentral MLS
  listingBrokerage: "Nathalie Mullinix REALTY UNIVERSAL, Inc.",

  // Business number for the Text buttons. Leave empty to hide them (never the owner's personal cell).
  businessPhone: "(808) 796-5007",

  // Analytics IDs live in analytics.js.
};
