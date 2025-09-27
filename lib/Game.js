const readline = require("readline");
const MortyLoader = require("./MortyLoader");
const FairRandomGenerator = require("./FairRandomGenerator");
const StatisticsCollector = require("./StatisticsCollector");
const TablePrinter = require("./TablePrinter");

class Game {
  constructor(config) {
    this.numBoxes = config.numBoxes;
    this.morty = MortyLoader.load(config.mortyPath);
    this.morty.numBoxes = this.numBoxes;
    this.stats = new StatisticsCollector();
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
  }

  async play() {
    console.log(
      `Morty: Oh geez, Rick, I'm gonna hide your portal gun in one of the ${this.numBoxes} boxes, okay?`
    );

    let playAgain = true;

    while (playAgain) {
      await this.playRound();
      playAgain = await this.askPlayAgain();
    }

    this.displayFinalStats();
    this.rl.close();
  }

  async playRound() {
    const round = this.stats.rounds.length + 1;

    console.log(`\n--- Round ${round} ---`);

    // Step 1: Hide portal gun using fair random (HMAC1)
    const prizeGenerator = new FairRandomGenerator(this.numBoxes);
    const prizeHmac = prizeGenerator.generateMortyValue();

    console.log(`Morty: HMAC1=${prizeHmac}`);
    console.log(
      `Morty: Rick, enter your number [0,${this.numBoxes}) so you don't whine later that I cheated, alright?`
    );

    const rickPrizeValue = await this.getNumberInput(`Rick: `, this.numBoxes);
    const prizeBox = prizeGenerator.calculateFinalResult(rickPrizeValue);

    // Step 2: Rick's initial guess
    console.log(
      `Morty: Okay, okay, I hid the gun. What's your guess [0,${this.numBoxes})?`
    );
    const rickGuess = await this.getNumberInput(`Rick: `, this.numBoxes);

    // Step 3: Box removal selection using fair random (HMAC2)
    console.log(
      `Morty: Let's, uh, generate another value now, I mean, to select a box to keep in the game.`
    );

    const removalGenerator = new FairRandomGenerator(2); // 2 choices for which box to keep
    const removalHmac = removalGenerator.generateMortyValue();

    console.log(`Morty: HMAC2=${removalHmac}`);
    console.log(
      `Morty: Rick, enter your number [0,2), and, uh, don't say I didn't play fair, okay?`
    );

    const rickRemovalValue = await this.getNumberInput(`Rick: `, 2);
    const removalSelection =
      removalGenerator.calculateFinalResult(rickRemovalValue);

    // Step 4: Morty determines which boxes to keep based on the removal selection
    const boxesToKeep = this.morty.getBoxesToKeep(
      rickGuess,
      this.numBoxes,
      removalSelection,
      prizeBox
    );
    // Ensure we keep exactly 2 boxes
    if (boxesToKeep.length !== 2) {
      boxesToKeep = this.ensureTwoBoxes(rickGuess, prizeBox, this.numBoxes);
    }

    const keptBoxesText = boxesToKeep
      .map((b) =>
        b === rickGuess ? `the box you chose, I mean ${b}` : `the box ${b}`
      )
      .join(" and ");
    console.log(`Morty: I'm keeping ${keptBoxesText}.`);

    // Step 5: Rick decides to switch or stay
    console.log(
      `Morty: You can switch your box (enter 0), or, you know, stick with it (enter 1).`
    );
    const switchChoice = await this.getNumberInput(`Rick: `, 2);

    let finalChoice;
    if (switchChoice === 0) {
      finalChoice = boxesToKeep.find((b) => b !== rickGuess);
    } else {
      finalChoice = rickGuess;
    }

    // Step 6: Reveal results with both verifications
    const prizeData = prizeGenerator.getVerificationData();
    const removalData = removalGenerator.getVerificationData();

    console.log(
      `Morty: Aww man, my 1st random value is ${prizeData.mortyValue}.`
    );
    console.log(`Morty: KEY1=${prizeData.secretKey}`);
    console.log(
      `Morty: So the 1st fair number is (${rickPrizeValue} + ${prizeData.mortyValue}) % ${this.numBoxes} = ${prizeBox}.`
    );

    console.log(
      `Morty: Aww man, my 2nd random value is ${removalData.mortyValue}.`
    );
    console.log(`Morty: KEY2=${removalData.secretKey}`);
    console.log(
      `Morty: Uh, okay, the 2nd fair number is (${rickRemovalValue} + ${removalData.mortyValue}) % 2 = ${removalSelection}`
    );

    console.log(`Morty: Your portal gun is in the box ${prizeBox}.`);

    const rickWon = finalChoice === prizeBox;
    if (rickWon) {
      console.log(`Morty: Aww man, you won, Rick!`);
    } else {
      console.log(
        `Morty: Aww man, you lost, Rick. Now we gotta go on one of *my* adventures!`
      );
    }

    // Record statistics
    this.stats.recordRound({
      round: round,
      rickSwitched: finalChoice !== rickGuess,
      rickWon: rickWon,
      prizeBox: prizeBox,
      initialGuess: rickGuess,
      finalChoice: finalChoice,
    });
  }

  ensureTwoBoxes(rickChoice, prizeBox, numBoxes) {
    const boxes = Array.from({ length: numBoxes }, (_, i) => i);

    // Always keep Rick's choice and the prize box
    const boxesToKeep = [rickChoice, prizeBox];

    // If they're the same, add another box
    if (boxesToKeep[0] === boxesToKeep[1]) {
      for (let i = 0; i < numBoxes; i++) {
        if (!boxesToKeep.includes(i)) {
          boxesToKeep.push(i);
          break;
        }
      }
      // Take only the first 2 boxes
      return boxesToKeep.slice(0, 2);
    }

    return boxesToKeep;
  }

  async getNumberInput(prompt, max) {
    return new Promise((resolve) => {
      this.rl.question(prompt, (answer) => {
        const num = parseInt(answer);
        if (isNaN(num) || num < 0 || num >= max) {
          console.log(`Please enter a number between 0 and ${max - 1}`);
          resolve(this.getNumberInput(prompt, max));
        } else {
          resolve(num);
        }
      });
    });
  }

  async askPlayAgain() {
    return new Promise((resolve) => {
      this.rl.question(
        "\nMorty: D-do you wanna play another round (y/n)? ",
        (answer) => {
          resolve(answer.toLowerCase().startsWith("y"));
        }
      );
    });
  }

  displayFinalStats() {
    console.log("\nMorty: Okay… uh, bye!");
    const stats = this.stats.getStats();
    TablePrinter.printStats(stats, this.morty);
  }
}

module.exports = Game;
