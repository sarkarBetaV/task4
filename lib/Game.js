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

    // Step 1: Hide portal gun using fair random
    const prizeGenerator = new FairRandomGenerator(this.numBoxes);
    const prizeHmac = prizeGenerator.generateMortyValue();

    console.log(`\n--- Round ${round} ---`);
    console.log(`Morty: ${this.morty.getRemarks(round, "hmac")}`);
    console.log(`Morty: HMAC=${prizeHmac}`);

    // Get Rick's value for prize selection
    const rickPrizeValue = await this.getNumberInput(
      `Morty: Rick, enter your number [0,${this.numBoxes}) for prize selection: `,
      this.numBoxes
    );
    const prizeBox = prizeGenerator.calculateFinalResult(rickPrizeValue);

    // Step 2: Rick's initial guess
    const rickGuess = await this.getNumberInput(
      `Morty: Okay, okay, I hid the gun. What's your guess [0,${this.numBoxes})? `,
      this.numBoxes
    );

    // Step 3: Morty removes boxes - FIXED: Calculate how many boxes to remove
    const boxesToRemove = this.numBoxes - 2; // Always leave 2 boxes
    const removalGenerator = new FairRandomGenerator(boxesToRemove);

    // Call Morty's chooseBox method
    this.morty.chooseBox(round, rickGuess, this.numBoxes, removalGenerator);

    // FIXED: Clearer prompt for box removal
    let removalPrompt;
    if (boxesToRemove === 1) {
      removalPrompt = `Morty: Rick, enter 0 for box removal (only one option): `;
    } else {
      removalPrompt = `Morty: Rick, enter your number [0,${boxesToRemove}) for box removal: `;
    }
    const rickRemovalValue = await this.getNumberInput(
      removalPrompt,
      boxesToRemove
    );

    const removalValue =
      removalGenerator.calculateFinalResult(rickRemovalValue);

    // Determine which boxes to keep - FIXED LOGIC
    let boxesToKeep;
    if (typeof this.morty.getBoxesToKeep === "function") {
      boxesToKeep = this.morty.getBoxesToKeep(
        rickGuess,
        this.numBoxes,
        removalValue,
        prizeBox
      );
    } else {
      boxesToKeep = this.getClassicBoxesToKeep(
        rickGuess,
        this.numBoxes,
        removalValue,
        prizeBox
      );
    }

    // FIXED: Validate that we keep exactly 2 boxes
    if (boxesToKeep.length !== 2) {
      console.log(`Morty: Uh, I meant to keep exactly 2 boxes... fixing...`);
      boxesToKeep = this.ensureTwoBoxes(rickGuess, prizeBox, this.numBoxes);
    }

    console.log(`Morty: I'm keeping boxes ${boxesToKeep.join(" and ")}.`);

    // Step 4: Rick decides to switch or stay - ONLY if we have 2 boxes
    let finalChoice = rickGuess;
    if (boxesToKeep.length === 2) {
      const otherBox = boxesToKeep.find((b) => b !== rickGuess);
      const switchChoice = await this.getNumberInput(
        `Morty: You can switch to box ${otherBox} (enter 0) or stick with your box (enter 1): `,
        2
      );
      finalChoice = switchChoice === 0 ? otherBox : rickGuess;
    }

    // Reveal results
    const prizeData = prizeGenerator.getVerificationData();

    console.log(
      `Morty: Aww man, my random value for prize was ${prizeData.mortyValue}.`
    );
    console.log(`Morty: KEY=${prizeData.secretKey}`);
    console.log(
      `Morty: So the fair number is (${rickPrizeValue} + ${prizeData.mortyValue}) % ${this.numBoxes} = ${prizeBox}.`
    );

    console.log(`Morty: Your portal gun is in box ${prizeBox}.`);

    const rickWon = finalChoice === prizeBox;
    const resultRemark = this.morty
      .getRemarks(round, "result")
      .replace("%RESULT%", rickWon ? "won" : "lost");
    console.log(`Morty: ${resultRemark}`);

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

  // FIXED: Ensure exactly 2 boxes are kept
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

  getClassicBoxesToKeep(rickChoice, numBoxes, randomValue, prizeBox) {
    const boxes = Array.from({ length: numBoxes }, (_, i) => i);

    // Classic Monty Hall: keep Rick's choice and prize box
    if (rickChoice === prizeBox) {
      // Rick chose correctly, remove all but Rick's choice and one other
      const otherBoxes = boxes.filter((box) => box !== rickChoice);
      const boxToKeep = otherBoxes[randomValue % otherBoxes.length];
      return [rickChoice, boxToKeep];
    } else {
      // Rick chose wrong, keep Rick's choice and prize box
      return [rickChoice, prizeBox];
    }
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
