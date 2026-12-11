import assert from 'node:assert/strict';
import {after, before, describe, it} from 'node:test';
import {createDatabase} from './db.js';
import {createAppServer, transferBookingRoom} from './index.js';

describe('Ex09 – Transfer booking room (soft delete + new booking + transaction + concurrency)', () => {
  let db;
  let server;
  let baseUrl;

  before(async () => {
    db = createDatabase(':memory:');
    server = createAppServer(db);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const {port} = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  it('Trường hợp A – Đổi phòng thành công: hủy mềm booking cũ, tạo booking mới ở phòng đích, giữ nguyên ngày/giờ', async () => {
    const createRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        roomId: 3,
        owner: 'Nam',
        title: 'Họp chuyển từ Phòng Mai',
        date: '2026-12-16',
        startTime: '09:00',
        endTime: '10:00',
      }),
    });
    assert.equal(createRes.status, 201);
    const {id: oldId} = await createRes.json();

    const countBefore = db.prepare('SELECT COUNT(*) AS total FROM bookings').get().total;
    const unrelatedBefore = db.prepare('SELECT * FROM bookings WHERE id = 1').get();

    const res = await fetch(`${baseUrl}/api/bookings/${oldId}/transfer`, {
      method: 'PATCH',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({targetRoomId: 2}),
    });
    assert.equal(res.status, 200);
    const payload = await res.json();
    assert.equal(payload.ok, true);
    assert.equal(payload.cancelledBookingId, oldId);
    assert.notEqual(payload.booking.id, oldId);
    assert.equal(payload.booking.roomId, 2);
    assert.equal(payload.booking.roomName, 'Phòng Trúc');
    assert.equal(payload.booking.owner, 'Nam');
    assert.equal(payload.booking.title, 'Họp chuyển từ Phòng Mai');
    assert.equal(payload.booking.date, '2026-12-16');
    assert.equal(payload.booking.startTime, '09:00');
    assert.equal(payload.booking.endTime, '10:00');

    const countAfter = db.prepare('SELECT COUNT(*) AS total FROM bookings').get().total;
    assert.equal(countAfter, countBefore + 1);

    const oldRow = db.prepare('SELECT * FROM bookings WHERE id = ?').get(oldId);
    assert.ok(oldRow);
    assert.equal(oldRow.room_id, 3, 'Không được UPDATE room_id của booking cũ');
    assert.equal(oldRow.start_time, '09:00');
    assert.equal(oldRow.end_time, '10:00');
    assert.ok(oldRow.cancelled_at, 'Booking cũ phải có cancelled_at');
    assert.ok(!Number.isNaN(Date.parse(oldRow.cancelled_at)));

    const newRow = db.prepare('SELECT * FROM bookings WHERE id = ?').get(payload.booking.id);
    assert.ok(newRow);
    assert.equal(newRow.room_id, 2);
    assert.equal(newRow.owner, oldRow.owner);
    assert.equal(newRow.title, oldRow.title);
    assert.equal(newRow.date, oldRow.date);
    assert.equal(newRow.start_time, oldRow.start_time);
    assert.equal(newRow.end_time, oldRow.end_time);
    assert.equal(newRow.cancelled_at, null);

    // Booking không liên quan không bị thay đổi
    const unrelatedAfter = db.prepare('SELECT * FROM bookings WHERE id = 1').get();
    assert.deepEqual(unrelatedAfter, unrelatedBefore);

    // Danh sách hoạt động chỉ chứa booking mới
    const listRes = await fetch(`${baseUrl}/api/bookings?owner=Nam`);
    const activeList = await listRes.json();
    assert.equal(activeList.some((b) => b.id === oldId), false);
    assert.equal(activeList.some((b) => b.id === payload.booking.id), true);
  });

  it('Trường hợp B – Phòng đích bị trùng một phần thời gian (409): giữ nguyên booking cũ và booking phòng đích', async () => {
    const sourceRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        roomId: 3,
        owner: 'Nam',
        title: 'Lịch Phòng Mai cần chuyển',
        date: '2026-12-17',
        startTime: '09:00',
        endTime: '10:00',
      }),
    });
    const {id: sourceId} = await sourceRes.json();

    const blockerRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        roomId: 1,
        owner: 'Hà',
        title: 'Lịch đang chiếm Phòng Sen',
        date: '2026-12-17',
        startTime: '09:30',
        endTime: '10:30',
      }),
    });
    const {id: blockerId} = await blockerRes.json();

    const countBefore = db.prepare('SELECT COUNT(*) AS total FROM bookings').get().total;
    const blockerBefore = db.prepare('SELECT * FROM bookings WHERE id = ?').get(blockerId);

    const res = await fetch(`${baseUrl}/api/bookings/${sourceId}/transfer`, {
      method: 'PATCH',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({targetRoomId: 1}),
    });
    assert.equal(res.status, 409);
    const errBody = await res.json();
    assert.ok(errBody.error);

    const countAfter = db.prepare('SELECT COUNT(*) AS total FROM bookings').get().total;
    assert.equal(countAfter, countBefore, 'Không được tạo booking mới khi bị trùng');

    const sourceAfter = db.prepare('SELECT * FROM bookings WHERE id = ?').get(sourceId);
    assert.equal(sourceAfter.room_id, 3);
    assert.equal(sourceAfter.cancelled_at, null, 'Booking cũ phải giữ nguyên trạng thái hoạt động');

    const blockerAfter = db.prepare('SELECT * FROM bookings WHERE id = ?').get(blockerId);
    assert.deepEqual(blockerAfter, blockerBefore, 'Booking đang có ở phòng đích không bị thay đổi');
  });

  it('loại trừ booking đã hủy ở phòng đích khi kiểm tra xung đột', async () => {
    const cancelledTargetRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        roomId: 2,
        owner: 'Hà',
        title: 'Lịch đã hủy ở Phòng Trúc',
        date: '2026-12-18',
        startTime: '10:00',
        endTime: '11:00',
      }),
    });
    const {id: cancelledTargetId} = await cancelledTargetRes.json();
    const cancelRes = await fetch(`${baseUrl}/api/bookings/${cancelledTargetId}/cancel`, {method: 'PATCH'});
    assert.equal(cancelRes.status, 200);

    const sourceRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        roomId: 3,
        owner: 'Nam',
        title: 'Đổi vào khung giờ đã hủy',
        date: '2026-12-18',
        startTime: '10:00',
        endTime: '11:00',
      }),
    });
    const {id: sourceId} = await sourceRes.json();

    const transferRes = await fetch(`${baseUrl}/api/bookings/${sourceId}/transfer`, {
      method: 'PATCH',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({targetRoomId: 2}),
    });
    assert.equal(transferRes.status, 200);
    const payload = await transferRes.json();
    assert.equal(payload.booking.roomId, 2);
  });

  it('xử lý các trường hợp lỗi biên (404 booking/phòng không tồn tại, 404 booking đã hủy, 400 trùng phòng hiện tại / dữ liệu sai)', async () => {
    // Booking không tồn tại
    let res = await fetch(`${baseUrl}/api/bookings/999999/transfer`, {
      method: 'PATCH',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({targetRoomId: 2}),
    });
    assert.equal(res.status, 404);

    // Tạo 1 booking hợp lệ
    const createRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        roomId: 3,
        owner: 'Nam',
        title: 'Kiểm thử biên',
        date: '2026-12-19',
        startTime: '13:00',
        endTime: '14:00',
      }),
    });
    const {id} = await createRes.json();

    // Phòng đích không tồn tại
    res = await fetch(`${baseUrl}/api/bookings/${id}/transfer`, {
      method: 'PATCH',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({targetRoomId: 999}),
    });
    assert.equal(res.status, 404);

    // Phòng đích trùng phòng hiện tại
    res = await fetch(`${baseUrl}/api/bookings/${id}/transfer`, {
      method: 'PATCH',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({targetRoomId: 3}),
    });
    assert.equal(res.status, 400);

    // targetRoomId không hợp lệ
    res = await fetch(`${baseUrl}/api/bookings/${id}/transfer`, {
      method: 'PATCH',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({targetRoomId: 'abc'}),
    });
    assert.equal(res.status, 400);

    // Hủy booking rồi thử đổi phòng -> 404
    await fetch(`${baseUrl}/api/bookings/${id}/cancel`, {method: 'PATCH'});
    res = await fetch(`${baseUrl}/api/bookings/${id}/transfer`, {
      method: 'PATCH',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({targetRoomId: 2}),
    });
    assert.equal(res.status, 404);
  });

  it('rollback transaction khi INSERT booking mới thất bại: booking cũ vẫn hoạt động', () => {
    const rollbackDb = createDatabase(':memory:');
    try {
      const inserted = rollbackDb
        .prepare('INSERT INTO bookings (room_id, owner, title, date, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)')
        .run(3, 'Nam', 'Test rollback đổi phòng', '2026-12-20', '09:00', '10:00');
      const targetId = Number(inserted.lastInsertRowid);
      const countBefore = rollbackDb.prepare('SELECT COUNT(*) AS total FROM bookings').get().total;

      rollbackDb.exec(`
        CREATE TRIGGER fail_insert_transfer_rollback
        BEFORE INSERT ON bookings
        BEGIN
          SELECT RAISE(ABORT, 'Simulated insert failure');
        END;
      `);

      const result = transferBookingRoom(rollbackDb, targetId, {targetRoomId: 2});
      assert.equal(result.status, 500);

      const countAfter = rollbackDb.prepare('SELECT COUNT(*) AS total FROM bookings').get().total;
      assert.equal(countAfter, countBefore);

      const oldRow = rollbackDb.prepare('SELECT * FROM bookings WHERE id = ?').get(targetId);
      assert.equal(oldRow.room_id, 3);
      assert.equal(oldRow.cancelled_at, null, 'Transaction phải rollback, booking cũ không được bị hủy');
    } finally {
      rollbackDb.close();
    }
  });

  it('kiểm soát 2 yêu cầu đổi phòng đồng thời vào cùng phòng đích cùng khung giờ: chỉ 1 thành công, 1 nhận 409', async () => {
    const res1 = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        roomId: 3,
        owner: 'Nam',
        title: 'Đồng thời A (Mai -> Trúc)',
        date: '2026-12-22',
        startTime: '10:00',
        endTime: '11:00',
      }),
    });
    const {id: idA} = await res1.json();

    const res2 = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        roomId: 1,
        owner: 'Hà',
        title: 'Đồng thời B (Sen -> Trúc)',
        date: '2026-12-22',
        startTime: '10:00',
        endTime: '11:00',
      }),
    });
    const {id: idB} = await res2.json();

    const [t1, t2] = await Promise.all([
      fetch(`${baseUrl}/api/bookings/${idA}/transfer`, {
        method: 'PATCH',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({targetRoomId: 2}),
      }),
      fetch(`${baseUrl}/api/bookings/${idB}/transfer`, {
        method: 'PATCH',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({targetRoomId: 2}),
      }),
    ]);

    const statuses = [t1.status, t2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [200, 409]);

    const activeInTruc = db
      .prepare("SELECT * FROM bookings WHERE room_id = 2 AND date = '2026-12-22' AND cancelled_at IS NULL")
      .all();
    assert.equal(activeInTruc.length, 1, 'Chỉ được phép có đúng 1 booking đang hoạt động ở phòng đích');

    const loserId = t1.status === 409 ? idA : idB;
    const loserRow = db.prepare('SELECT * FROM bookings WHERE id = ?').get(loserId);
    assert.equal(loserRow.cancelled_at, null, 'Booking bị từ chối phải vẫn hoạt động ở phòng cũ');
  });

  it('không làm hỏng các chức năng cũ (GET rooms, POST booking, PATCH reschedule, PATCH cancel)', async () => {
    const roomsRes = await fetch(`${baseUrl}/api/rooms`);
    assert.equal(roomsRes.status, 200);
    const rooms = await roomsRes.json();
    assert.equal(rooms.length, 3);

    const postRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        roomId: 1,
        owner: 'Nam',
        title: 'Regression check',
        date: '2026-12-23',
        startTime: '08:00',
        endTime: '09:00',
      }),
    });
    assert.equal(postRes.status, 201);
    const {id} = await postRes.json();

    const rescheduleRes = await fetch(`${baseUrl}/api/bookings/${id}/reschedule`, {
      method: 'PATCH',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({startTime: '09:00', endTime: '10:00'}),
    });
    assert.equal(rescheduleRes.status, 200);
    const {booking: rescheduled} = await rescheduleRes.json();

    const cancelRes = await fetch(`${baseUrl}/api/bookings/${rescheduled.id}/cancel`, {method: 'PATCH'});
    assert.equal(cancelRes.status, 200);
  });
});

