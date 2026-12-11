/* Everything the owner may need to change lives here. */
window.SITE = {
  price: 798000,
  assumableRate: 4.875,          // VA loan note rate, percent

  // Today's average 30-year fixed rate (Freddie Mac PMMS). Update weekly-ish.
  marketRate: 7.21,             // Freddie Mac PMMS 30-yr fixed
  marketRateDate: "Nov 25, 2026",

  // Base-case down payment for the public savings example. The loan balance stays off the site (Kahi, Dec 1 2026).
  exampleDown: 79800,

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
