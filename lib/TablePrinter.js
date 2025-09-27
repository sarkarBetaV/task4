class TablePrinter {
    static printStats(stats, morty) {
        console.log('\n                  GAME STATS');
        console.log('┌──────────────┬───────────────┬─────────────┐');
        console.log('│ Game results │ Rick switched │ Rick stayed │');
        console.log('├──────────────┼───────────────┼─────────────┤');
        
        // Rounds
        console.log(`│ Rounds       │ ${stats.switched.rounds.toString().padEnd(13)} │ ${stats.stayed.rounds.toString().padEnd(11)} │`);
        
        // Wins
        console.log(`│ Wins         │ ${stats.switched.wins.toString().padEnd(13)} │ ${stats.stayed.wins.toString().padEnd(11)} │`);
        
        // Experimental Probability - Handle null (division by zero)
        const switchedExpProb = stats.switched.experimentalProbability !== null ? 
            (stats.switched.experimentalProbability * 100).toFixed(1) + '%' : 'N/A';
        const stayedExpProb = stats.stayed.experimentalProbability !== null ? 
            (stats.stayed.experimentalProbability * 100).toFixed(1) + '%' : 'N/A';
        
        console.log(`│ P (estimate) │ ${switchedExpProb.padEnd(13)} │ ${stayedExpProb.padEnd(11)} │`);
        
        // Theoretical Probability
        const switchedTheoretical = (morty.getTheoreticalProbability(true, morty.numBoxes) * 100).toFixed(1) + '%';
        const stayedTheoretical = (morty.getTheoreticalProbability(false, morty.numBoxes) * 100).toFixed(1) + '%';
        
        console.log(`│ P (exact)    │ ${switchedTheoretical.padEnd(13)} │ ${stayedTheoretical.padEnd(11)} │`);
        
        console.log('└──────────────┴───────────────┴─────────────┘');
    }
}

module.exports = TablePrinter;