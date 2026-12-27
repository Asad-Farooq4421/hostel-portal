// Checks the main rules of the API from start to finish.
// 1. Start the server (npm run dev)   2. In a second terminal: npm test
// The test starts from fresh sample data, and puts it back at the end.
require('dotenv').config();
const { execSync } = require('child_process');

const API = `http://localhost:${process.env.PORT || 5000}/api`;
let passed = 0;
let failed = 0;

function check(name, isOk, details = '') {
  if (isOk) passed += 1;
  else failed += 1;
  console.log(`${isOk ? 'PASS' : 'FAIL'}  ${name}${isOk ? '' : `  ${JSON.stringify(details)}`}`);
}

async function call(method, path, token, body) {
  const response = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    },
    body: body && JSON.stringify(body)
  });
  return { status: response.status, ...(await response.json()) };
}

async function login(email, password) {
  return (await call('POST', '/auth/login', null, { email, password })).token;
}

async function run() {
  execSync('node seed.js');

  // ---------- Part 2: Login and roles ----------
  const wrong = await call('POST', '/auth/login', null, { email: 'asad@hostel.pk', password: 'nope' });
  check('Wrong password gives 401', wrong.status === 401, wrong);

  const trick = await call('POST', '/auth/login', null, { email: { $gt: '' }, password: 'Student@123' });
  check('MongoDB operator in the email is refused', trick.status === 401, trick);

  const sneaky = await call('POST', '/auth/register', null, {
    name: 'Test User', email: 'test@hostel.pk', password: 'Student@123',
    registrationNo: 'FA23-BCS-999', role: 'warden'
  });
  check('Registering as warden still makes a student', sneaky.user?.role === 'student', sneaky);

  const again = await call('POST', '/auth/register', null, {
    name: 'Test User', email: 'test@hostel.pk', password: 'Student@123', registrationNo: 'FA23-BCS-998'
  });
  check('Same email twice gives 409', again.status === 409, again);

  const warden = await login('warden@hostel.pk', 'Warden@123');
  const asad = await login('asad@hostel.pk', 'Student@123');
  const hamza = await login('hamza@hostel.pk', 'Student@123');
  const testUser = sneaky.token;

  check('No token gives 401', (await call('GET', '/rooms')).status === 401);
  check('Bad token gives 401', (await call('GET', '/rooms', 'abc')).status === 401);
  check('Student cannot open statistics (403)', (await call('GET', '/stats', asad)).status === 403);

  // ---------- Part 1: Rooms ----------
  const rooms = (await call('GET', '/rooms', asad)).data;
  check('24 sample rooms', rooms.length === 24, rooms.length);
  const roomByNumber = (number) => rooms.find((room) => room.roomNumber === number);

  const newRoom = { roomNumber: 'b-309', block: 'B', floor: 3, capacity: 1, monthlyRent: 20000, occupied: 1 };
  check('Student cannot add a room (403)', (await call('POST', '/rooms', asad, newRoom)).status === 403);
  const created = await call('POST', '/rooms', warden, newRoom);
  check('Warden adds a room', created.status === 201 && created.data.roomNumber === 'B-309', created);
  check('"occupied" cannot be typed in by hand', created.data.occupied === 0, created);
  check('Same room number gives 409', (await call('POST', '/rooms', warden, newRoom)).status === 409);
  const tooMany = await call('PUT', `/rooms/${created.data._id}`, warden, { capacity: 9 });
  check('More than 4 beds gives 400', tooMany.status === 400, tooMany);
  const shrink = await call('PUT', `/rooms/${roomByNumber('A-104')._id}`, warden, { capacity: 1 });
  check('Beds cannot go below the students inside', shrink.status === 400, shrink);
  const used = await call('DELETE', `/rooms/${roomByNumber('A-104')._id}`, warden);
  check('A room in use cannot be deleted', used.status === 400, used);
  check('Invalid room id gives 400', (await call('PUT', '/rooms/abc', warden, { floor: 1 })).status === 400);

  // ---------- Part 3: Applications ----------
  const full = await call('POST', '/applications', asad, { roomId: roomByNumber('A-102')._id });
  check('Cannot apply for a full room', full.status === 400, full);

  const lastBed = created.data._id; // B-309 has exactly one bed
  const operator = await call('POST', '/applications', asad, { roomId: { $ne: null } });
  check('MongoDB operator as the room id is refused', operator.status === 400, operator);
  const halfFloor = await call('PUT', `/rooms/${lastBed}`, warden, { floor: 1.5 });
  check('Floor 1.5 gives 400', halfFloor.status === 400, halfFloor);

  const first = await call('POST', '/applications', asad, { roomId: lastBed, note: 'Near the stairs please' });
  check('Student applies, status is Pending', first.status === 201 && first.data.status === 'Pending', first);
  const second = await call('POST', '/applications', asad, { roomId: roomByNumber('B-204')._id });
  check('Second active application gives 409', second.status === 409, second);

  const other = await call('POST', '/applications', testUser, { roomId: lastBed });
  const setStatus = (id, body, token = warden) => call('PUT', `/applications/${id}/status`, token, body);

  check('Student cannot approve (403)', (await setStatus(first.data._id, { status: 'Approved' }, asad)).status === 403);
  const jump = await setStatus(first.data._id, { status: 'Checked In' });
  check('Pending cannot jump to Checked In', jump.status === 400, jump);

  // Approve two students for ONE bed at the same moment
  const race = await Promise.all([
    setStatus(first.data._id, { status: 'Approved' }),
    setStatus(other.data._id, { status: 'Approved' })
  ]);
  const results = race.map((result) => result.status).sort().join();
  check('One bed, two approvals together: only one wins', results === '200,400', race);

  // Approve the SAME application five times at the same moment
  const loser = race[0].status === 200 ? other : first;
  const loserToken = loser === other ? testUser : asad;
  const bigRoom = roomByNumber('B-204')._id;
  const clicks = await Promise.all(
    Array.from({ length: 5 }, () => setStatus(loser.data._id, { status: 'Approved', roomId: bigRoom }))
  );
  const wins = clicks.filter((result) => result.status === 200).length;
  const bigRoomNow = (await call('GET', '/rooms', warden)).data.find((room) => room._id === bigRoom);
  check('Five clicks on Approve take only one bed', wins === 1 && bigRoomNow.occupied === 1, { wins, bigRoomNow });

  const cancel = await call('DELETE', `/applications/${loser.data._id}`, loserToken);
  check('An approved application cannot be cancelled', cancel.status === 404, cancel);

  const mine = (await call('GET', '/applications', asad)).data;
  check('Student sees only their own applications', mine.length === 1, mine.length);

  await setStatus(loser.data._id, { status: 'Checked In' });
  const residents = await call('GET', `/rooms/${bigRoom}/residents`, warden);
  check('Checked in student is listed in the room', residents.count === 1, residents);

  // ---------- Part 1: Fees ----------
  const studentId = residents.data[0].student._id;
  const fee = await call('POST', '/fees', warden, { studentId, month: '2027-01' });
  check('Fee uses the room rent when no amount is given', fee.data?.amount === bigRoomNow.monthlyRent, fee);
  const sameMonth = await call('POST', '/fees', warden, { studentId, month: '2027-01' });
  check('Two fees for one month gives 409', sameMonth.status === 409, sameMonth);
  const badMonth = await call('POST', '/fees', warden, { studentId, month: '2027-13' });
  check('Month 13 gives 400', badMonth.status === 400, badMonth);
  check('Student cannot mark a fee paid (403)', (await call('PUT', `/fees/${fee.data._id}/pay`, asad)).status === 403);
  const paid = await call('PUT', `/fees/${fee.data._id}/pay`, warden);
  check('Warden marks a fee paid', paid.data?.status === 'Paid' && Boolean(paid.data.paidAt), paid);
  check('A paid fee cannot be paid twice', (await call('PUT', `/fees/${fee.data._id}/pay`, warden)).status === 404);
  const hamzaFees = (await call('GET', '/fees', hamza)).data;
  check('Student sees only their own fees',
    hamzaFees.length === 4 && hamzaFees.every((item) => item.student.name === 'Hamza Tariq'), hamzaFees.length);

  // ---------- Check out and statistics ----------
  await setStatus(loser.data._id, { status: 'Checked Out' });
  const after = (await call('GET', '/rooms', warden)).data;
  check('Check out frees the bed', after.find((room) => room._id === bigRoom).occupied === 0);
  const newTry = await call('POST', '/applications', loserToken, { roomId: bigRoom });
  check('After check out the student can apply again', newTry.status === 201, newTry);

  const stats = (await call('GET', '/stats', warden)).data;
  const sum = (list, field) => list.reduce((total, item) => total + item[field], 0);
  check('Statistics match the rooms list',
    sum(stats.bedsByBlock, 'occupied') === sum(after, 'occupied') &&
    sum(stats.bedsByBlock, 'beds') === sum(after, 'capacity'), stats.bedsByBlock);
  const allFees = (await call('GET', '/fees', warden)).data;
  check('Statistics match the fees list',
    sum(stats.feesByMonth, 'paid') + sum(stats.feesByMonth, 'unpaid') === sum(allFees, 'amount'), stats.feesByMonth);

  const unpaid = allFees.filter((item) => item.status === 'Unpaid');
  check('Total unpaid matches the fees list', stats.totalUnpaid === sum(unpaid, 'amount'), stats.totalUnpaid);

  execSync('node seed.js');
  console.log(`\n${passed} passed, ${failed} failed. Sample data has been reset.`);
  process.exitCode = failed ? 1 : 0;
}

run().catch((error) => {
  console.error('Could not run the tests. Is the server running?', error.message);
  process.exitCode = 1;
});
