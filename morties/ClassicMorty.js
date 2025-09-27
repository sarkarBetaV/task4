const BaseMorty = require('./BaseMorty');

class ClassicMorty extends BaseMorty {
    constructor() {
        super("Classic Morty");
    }

    chooseBox(round, rickChoice, numBoxes, fairRandomGenerator) {
        // Classic Morty always generates a random value (to conceal information)
        const hmac = fairRandomGenerator.generateMortyValue();
        console.log(`Morty: ${this.getRemarks(round, 'hmac')}`);
        console.log(`Morty: HMAC=${hmac}`);
        return hmac;
    }

    getBoxesToKeep(rickChoice, numBoxes, randomValue, prizeBox) {
        // Classic Morty never removes the portal gun
        const allBoxes = Array.from({length: numBoxes}, (_, i) => i);
        
        if (rickChoice === prizeBox) {
            // Rick's initial guess is CORRECT
            // Use the random value to decide which other box to keep
            const emptyBoxes = allBoxes.filter(box => box !== prizeBox);
            const boxToKeep = emptyBoxes[randomValue % emptyBoxes.length];
            return [rickChoice, boxToKeep]; // Keep Rick's box + one random empty box
        } else {
            // Rick's initial guess is WRONG
            // Ignore the random value, always keep the prize box
            return [rickChoice, prizeBox]; // Keep Rick's box + prize box
        }
    }

    getTheoreticalProbability(rickSwitched, numBoxes) {
        // Classic Monty Hall probabilities
        if (rickSwitched) {
            return (numBoxes - 1) / numBoxes; // Switch win rate
        } else {
            return 1 / numBoxes; // Stay win rate
        }
    }

    getRemarks(round, situation) {
        const remarks = {
            hmac: [
                "Here's the HMAC so you don't whine later that I cheated, alright?",
                "See? I'm playing fair. Here's the HMAC thingy.",
                "HMAC generated. Happy now, Rick?"
            ],
            choice: [
                "Okay, okay, I hid the gun.",
                "Alright, it's hidden. Your turn, Rick.",
                "Portal gun's hidden. Good luck guessing."
            ],
            result: [
                "Aww man, you %RESULT%, Rick.",
                "Well, looks like you %RESULT%.",
                "%RESULT%! Told you I was playing fair."
            ]
        };

        const situationRemarks = remarks[situation] || [];
        return situationRemarks[Math.floor(Math.random() * situationRemarks.length)];
    }
}

module.exports = ClassicMorty;