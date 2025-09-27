const BaseMorty = require('./BaseMorty');

class LazyMorty extends BaseMorty {
    constructor() {
        super("Lazy Morty");
    }

    chooseBox(round, rickChoice, numBoxes, fairRandomGenerator) {
        // Lazy Morty: "without generating any random numbers at all"
        // But we still need to go through the HMAC protocol for fairness
        const hmac = fairRandomGenerator.generateMortyValue();
        console.log(`Morty: ${this.getRemarks(round, 'hmac')}`);
        console.log(`Morty: HMAC=${hmac}`);
        return hmac;
    }

    getBoxesToKeep(rickChoice, numBoxes, randomValue, prizeBox) {
        // Lazy Morty: removes boxes with lowest possible indices
        const boxes = Array.from({length: numBoxes}, (_, i) => i);
        
        // Never remove the prize box
        // Always keep: Rick's choice + Prize box
        const boxesToKeep = [rickChoice, prizeBox];
        
        // If Rick chose the prize, we need to keep one additional box
        // Remove boxes with lowest indices first
        if (boxesToKeep[0] === boxesToKeep[1]) {
            // Rick chose prize - keep one more box (lowest available index)
            for (let i = 0; i < numBoxes; i++) {
                if (!boxesToKeep.includes(i)) {
                    boxesToKeep.push(i);
                    break;
                }
            }
        }
        
        // Sort and return (ignore randomValue completely)
        return [...new Set(boxesToKeep)].sort((a, b) => a - b);
    }

    getTheoreticalProbability(rickSwitched, numBoxes) {
        // Same probabilities as Classic Monty Hall
        if (rickSwitched) {
            return (numBoxes - 1) / numBoxes;
        } else {
            return 1 / numBoxes;
        }
    }

    getRemarks(round, situation) {
        const remarks = {
            hmac: "Uhh, here's some HMAC thing... I guess...",
            choice: "Yeah, whatever, I put it somewhere...",
            reveal: "Can we just get this over with?",
            result: "Whatever, you %RESULT%. Can I go now?"
        };
        return remarks[situation] || "I'm too tired for this...";
    }
}

module.exports = LazyMorty;