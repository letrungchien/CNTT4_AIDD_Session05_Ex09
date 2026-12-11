import {useState} from 'react';

export default function RoomTransferForm({booking, rooms, onCancel, onSubmit}) {
  const availableRooms = rooms.filter((room) => room.id !== booking.roomId);
  const [targetRoomId, setTargetRoomId] = useState(
    availableRooms.length > 0 ? String(availableRooms[0].id) : '',
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    if (!targetRoomId) {
      setErrorMessage('Vui lòng chọn phòng đích để chuyển lịch.');
      return;
    }

    const numericTargetId = Number(targetRoomId);
    if (numericTargetId === booking.roomId) {
      setErrorMessage('Phòng đích phải khác phòng hiện tại.');
      return;
    }

    if (onSubmit) {
      setSubmitting(true);
      try {
        const result = await onSubmit(booking.id, numericTargetId);
        if (result?.message) {
          setStatusMessage(result.message);
        }
      } catch (err) {
        setErrorMessage(err.message || 'Không thể đổi phòng.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const selectedRoom = availableRooms.find((room) => room.id === numericTargetId);
    const targetName = selectedRoom ? selectedRoom.name : `Phòng #${numericTargetId}`;
    setStatusMessage(
      `Giai đoạn 1 (chỉ dựng giao diện): chưa kết nối API đổi phòng sang ${targetName}. Dữ liệu lịch đặt phòng chưa bị thay đổi.`,
    );
  };

  return (
    <form className="booking-transfer-form" onSubmit={handleSubmit} aria-label="Biểu mẫu đổi phòng">
      <div className="transfer-header">
        <h3 className="transfer-title">Đổi phòng họp</h3>
        <p className="transfer-summary">
          Lịch hiện tại: <strong>{booking.title}</strong> (Người đặt: {booking.owner})
        </p>
      </div>

      <div className="transfer-grid">
        <label>
          Phòng hiện tại
          <input type="text" value={booking.roomName} readOnly disabled />
        </label>

        <label>
          Phòng đích
          <select
            value={targetRoomId}
            onChange={(event) => {
              setTargetRoomId(event.target.value);
              setErrorMessage('');
              setStatusMessage('');
            }}
            disabled={submitting || availableRooms.length === 0}
          >
            {availableRooms.length === 0 ? (
              <option value="">Không có phòng khác khả dụng</option>
            ) : (
              availableRooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name} ({room.capacity} chỗ)
                </option>
              ))
            )}
          </select>
        </label>

        <label>
          Ngày đặt phòng
          <input type="date" value={booking.date} readOnly disabled />
        </label>

        <label>
          Giờ bắt đầu
          <input type="time" value={booking.startTime} readOnly disabled />
        </label>

        <label>
          Giờ kết thúc
          <input type="time" value={booking.endTime} readOnly disabled />
        </label>
      </div>

      <div className="transfer-feedback" aria-live="polite">
        {errorMessage && (
          <p className="booking-edit-error" role="alert">
            {errorMessage}
          </p>
        )}
        {statusMessage && (
          <p className="transfer-status-notice" role="status">
            {statusMessage}
          </p>
        )}
      </div>

      <div className="booking-edit-actions">
        <button
          type="submit"
          className="btn-primary"
          disabled={submitting || availableRooms.length === 0}
        >
          {submitting ? 'Đang xử lý...' : 'Xác nhận đổi phòng'}
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={submitting}
          onClick={onCancel}
        >
          Hủy
        </button>
      </div>
    </form>
  );
}

