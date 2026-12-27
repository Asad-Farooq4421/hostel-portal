// Part 1: Rooms, fees and statistics
// All numbers on the warden's dashboard are calculated by MongoDB
// with aggregation pipelines. Each pipeline is a list of steps,
// and the output of one step is the input of the next.
const Room = require('../models/Room');
const Application = require('../models/Application');
const Fee = require('../models/Fee');
const asyncHandler = require('../utils/asyncHandler');

// Beds and occupied beds in each block
function getBedsByBlock() {
  return Room.aggregate([
    {
      $group: {
        _id: '$block', // one result per block
        rooms: { $sum: 1 }, // count the rooms
        beds: { $sum: '$capacity' }, // add up all beds
        occupied: { $sum: '$occupied' } // add up the taken beds
      }
    },
    { $project: { _id: 0, block: '$_id', rooms: 1, beds: 1, occupied: 1 } },
    { $sort: { block: 1 } }
  ]);
}

// How many applications are in each status
function getApplicationsByStatus() {
  return Application.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $project: { _id: 0, status: '$_id', count: 1 } }
  ]);
}

// Paid and unpaid money for each month
function getFeesByMonth() {
  return Fee.aggregate([
    {
      $group: {
        _id: '$month',
        // $cond works like if/else: add the amount if Paid, otherwise add 0
        paid: { $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, '$amount', 0] } },
        unpaid: { $sum: { $cond: [{ $eq: ['$status', 'Unpaid'] }, '$amount', 0] } }
      }
    },
    { $sort: { _id: -1 } }, // newest month first
    { $limit: 6 }, // keep the latest six
    { $sort: { _id: 1 } }, // back to oldest first for the chart
    { $project: { _id: 0, month: '$_id', paid: 1, unpaid: 1 } }
  ]);
}

// All unpaid money, from every month
async function getTotalUnpaid() {
  const [result] = await Fee.aggregate([
    { $match: { status: 'Unpaid' } },
    { $group: { _id: null, total: { $sum: '$amount' } } } // _id: null puts everything in one group
  ]);
  return result ? result.total : 0;
}

// The five students who owe the most
function getTopUnpaidStudents() {
  return Fee.aggregate([
    { $match: { status: 'Unpaid' } }, // keep unpaid fees only
    { $group: { _id: '$student', owed: { $sum: '$amount' }, months: { $sum: 1 } } },
    { $sort: { owed: -1, _id: 1 } },
    { $limit: 5 },
    // $lookup joins another collection, like JOIN in SQL
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'student' } },
    { $unwind: '$student' }, // $lookup gives an array, we want the single student
    {
      $project: {
        _id: 0,
        name: '$student.name',
        registrationNo: '$student.registrationNo',
        owed: 1,
        months: 1
      }
    }
  ]);
}

// GET /api/stats   (warden only)
exports.getStats = asyncHandler(async (req, res) => {
  // The five queries do not depend on each other, so they run at the same time.
  const [bedsByBlock, applicationsByStatus, feesByMonth, totalUnpaid, topUnpaid] = await Promise.all([
    getBedsByBlock(),
    getApplicationsByStatus(),
    getFeesByMonth(),
    getTotalUnpaid(),
    getTopUnpaidStudents()
  ]);

  res.json({
    success: true,
    data: { bedsByBlock, applicationsByStatus, feesByMonth, totalUnpaid, topUnpaid }
  });
});
