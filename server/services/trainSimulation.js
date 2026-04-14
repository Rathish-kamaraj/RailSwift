const MOCK_TRAINS = {
  '12635': {
    trainNumber: '12635',
    trainName: 'Vaigai Express',
    route: [
      { station: 'Chennai Egmore (MS)', arrival: 'Source', dep: '13:50', dist: '0 km' },
      { station: 'Tambaram (TBM)', arrival: '14:18', dep: '14:20', dist: '25 km' },
      { station: 'Chengalpattu (CGL)', arrival: '14:48', dep: '14:50', dist: '56 km' },
      { station: 'Villupuram Jn (VM)', arrival: '16:00', dep: '16:05', dist: '159 km' },
      { station: 'Vridhachalam Jn (VRI)', arrival: '16:45', dep: '16:47', dist: '213 km' },
      { station: 'Ariyalur (ALU)', arrival: '17:24', dep: '17:25', dist: '267 km' },
      { station: 'Tiruchchirapali (TPJ)', arrival: '18:40', dep: '18:45', dist: '336 km' },
      { station: 'Dindigul Jn (DG)', arrival: '19:57', dep: '20:00', dist: '431 km' },
      { station: 'Madurai Jn (MDU)', arrival: '21:15', dep: 'Destination', dist: '493 km' }
    ],
    currentIndex: 0,
    delayMins: 0,
    status: 'On Time'
  },
  '12000': {
    trainNumber: '12000',
    trainName: 'Default Mock Express',
    route: [
      { station: 'New Delhi (NDLS)', arrival: 'Source', dep: '06:00', dist: '0 km' },
      { station: 'Agra Cantt (AGC)', arrival: '08:00', dep: '08:05', dist: '195 km' },
      { station: 'Bhopal (BPL)', arrival: '12:00', dep: '12:10', dist: '702 km' },
      { station: 'Mumbai (BCT)', arrival: '16:00', dep: 'Destination', dist: '1384 km' }
    ],
    currentIndex: 0,
    delayMins: 0,
    status: 'On Time'
  }
};

const startSimulation = () => {
  setInterval(() => {
    Object.values(MOCK_TRAINS).forEach(train => {
      // Simulate moving to next station frequently enough for demo to look dynamic (30% chance every 4s)
      if (Math.random() < 0.3 && train.currentIndex < train.route.length - 1) {
        train.currentIndex++;
      } else if (train.currentIndex === train.route.length - 1 && Math.random() < 0.1) {
        // restart train at beginning occasionally to keep loop alive
        train.currentIndex = 0;
      }
      
      // Randomly modify delay
      if (Math.random() < 0.1) {
        const delta = Math.floor(Math.random() * 5) - 2; // -2 to +2
        train.delayMins = Math.max(0, train.delayMins + delta);
        train.status = train.delayMins > 0 ? `Delayed by ${train.delayMins} mins` : 'On Time';
      }
    });
  }, 4000); // Check every 4 seconds so it's lively and fast for testing purposes
};

const getLiveTrainStatus = async (trainQuery, db) => {
  return new Promise((resolve, reject) => {
    const processTrainNo = (trainNumber) => {
      let targetTrain = MOCK_TRAINS[trainNumber];
      if (!targetTrain) {
        // Deep copy default if it wasn't registered
        targetTrain = JSON.parse(JSON.stringify(Object.values(MOCK_TRAINS)[0]));
        targetTrain.trainNumber = trainNumber;
        targetTrain.trainName = `Special Express ${trainNumber}`;
        // Store it so it can evolve in the simulation
        MOCK_TRAINS[trainNumber] = targetTrain; 
      }
      
      const routeWithStatus = targetTrain.route.map((stop, i) => {
        let statusStr = '';
        if (i < targetTrain.currentIndex) statusStr = 'passed';
        else if (i === targetTrain.currentIndex) statusStr = 'current';
        else statusStr = 'upcoming';
        return { ...stop, status: statusStr };
      });

      resolve({
        trainNumber: targetTrain.trainNumber,
        trainName: targetTrain.trainName,
        currentStation: targetTrain.route[targetTrain.currentIndex].station,
        nextStation: targetTrain.route[Math.min(targetTrain.currentIndex + 1, targetTrain.route.length - 1)].station,
        status: targetTrain.status,
        delay: `${targetTrain.delayMins} mins`,
        eta: targetTrain.route[targetTrain.route.length - 1].arrival,
        route: routeWithStatus,
        lastUpdated: new Date().toLocaleTimeString()
      });
    };

    if (trainQuery.length === 10) {
      // It's a PNR, find the train number via local SQLite DB instance
      db.get(`SELECT trainNumber FROM bookings WHERE pnr = ?`, [trainQuery], (err, row) => {
        if (err || !row) {
          resolve(null);
        } else {
          processTrainNo(row.trainNumber);
        }
      });
    } else {
      processTrainNo(trainQuery);
    }
  });
};

module.exports = { startSimulation, getLiveTrainStatus };
