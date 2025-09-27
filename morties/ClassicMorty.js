const BaseMorty = require('./BaseMorty');

class ClassicMorty extends BaseMorty {
    constructor() {
        super("Classic Morty");
    }

    chooseBox(round, rickChoice, numBoxes, fairRandomGenerator) {
        // Classic Morty always generates a random value (even if not used)
        const hmac = fairRandomGenerator.generateMortyValue();
        console.log(`Morty: ${this.getRemarks(round, 'hmac')}`);
        console.log(`Morty: HMAC=${hmac}`);
        return hmac;
    }

    getBoxesToKeep(rickChoice, numBoxes, randomValue, prizeBox) {
        // Classic Morty never removes the prize box
        if (rickChoice === prizeBox) {
            // Rick chose correctly - use random value to choose which other box to keep
            const boxes = Array.from({length: numBoxes}, (_, i) => i);
            const otherBoxes = boxes.filter(box => box !== rickChoice);
            const boxToKeep = otherBoxes[randomValue % otherBoxes.length];
            return [rickChoice, boxToKeep];
        } else {
            // Rick chose wrong - keep prize box (ignore random value)
            return [rickChoice, prizeBox];
        }
    }

    getTheoreticalProbability(rickSwitched, numBoxes) {
        // Classic Monty Hall probabilities
        if (rickSwitched) {
            return (numBoxes - 1) / numBoxes;
        } else {
            return 1 / numBoxes;
        }
    }
}

module.exports = ClassicMorty;