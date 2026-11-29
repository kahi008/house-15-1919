/* Everything the owner may need to change lives here. */
window.SITE = {
  price: 847000,
  assumableRate: 4.89,          // VA loan note rate, percent

  // Today's average 30-year fixed rate (Freddie Mac PMMS). Update weekly-ish.
  marketRate: 7.21,             // Freddie Mac PMMS 30-yr fixed
  marketRateDate: "Nov 25, 2026",

  // Fill these in to turn on the full payment calculator.
  loanBalance: 670000,          // approximate unpaid principal (Kahi, Nov 27 2026)
  loanMonthsLeft: 310,          // 30-yr loan from about Sept 2022
  loanMonthlyPI: 3800,          // approximate principal + interest (Kahi, Nov 28 2026); replace with the statement figure
  sellerCarryRate: 4.8,         // base-case owner financing rate; negotiable (Kahi, Nov 28 2026). The base case on the home page is written out in index.html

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

  // Analytics IDs live in analytics.js.
};
