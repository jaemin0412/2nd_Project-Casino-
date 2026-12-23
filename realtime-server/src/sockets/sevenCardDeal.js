const SEVEN_CARD_STREETS = ['3RD', '4TH', '5TH', '6TH', '7TH'];

function dealOne(deck, seat) {
  if (!seat || seat.isEmpty || seat.folded || seat.cards.length >= 7 || !deck.length) return;
  const card = deck.pop();
  card.open = seat.cards.length >= 2 && seat.cards.length <= 5;
  seat.cards.push(card);
}

function dealOpeningCards(deck, seats, order) {
  for (let pass = 0; pass < 3; pass++) {
    for (const index of order) dealOne(deck, seats[index]);
  }
}

function dealNextStreet(game, seats) {
  const next = SEVEN_CARD_STREETS[game.roundNumber];
  if (!next) return false;
  game.roundNumber += 1;
  game.street = next;
  game.phase = next;
  for (let step = 1; step <= seats.length; step++) {
    dealOne(game.deck, seats[(game.dealerIdx + step) % seats.length]);
  }
  return true;
}

module.exports = { SEVEN_CARD_STREETS, dealOpeningCards, dealNextStreet };
