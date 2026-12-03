
    const startDateInput = document.getElementById('startDate');
    const calendarGrid = document.getElementById('calendarGrid');
    const selectionBanner = document.getElementById('selectionBanner');
    const selectionText = document.getElementById('selectionText');
    const appointmentDescription = document.getElementById('appointmentDescription');
    const confirmBtn = document.getElementById('confirmBtn');
    const cancelTaskBtn = document.getElementById('cancelTaskBtn');

    let currentStartDate = new Date();
    let selectedAppointment = null;
    const confirmedAppointments = new Map();
    const customTimeSlots = new Map();

    // Format Date object as YYYY-MM-DD in local time for <input type="date">
    function formatDateForInput(date) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    // Parse YYYY-MM-DD safely in local timezone (avoids UTC off-by-one bugs)
    function parseInputDate(dateString) {
      const [year, month, day] = dateString.split('-').map(Number);
      return new Date(year, month - 1, day);
    }

    function formatTimeForDisplay(timeValue) {
      const [hour, minute] = timeValue.split(':').map(Number);
      const period = hour < 12 ? 'AM' : 'PM';
      const displayHour = hour % 12 || 12;
      return `${String(displayHour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
    }

    function timeToMinutes(time) {
      const [clock, period] = time.split(' ');
      let [hour, minute] = clock.split(':').map(Number);
      if (hour === 12) {
        hour = 0;
      }
      if (period === 'PM') {
        hour += 12;
      }
      return hour * 60 + minute;
    }

    function renderCalendar(startDate) {
      calendarGrid.innerHTML = '';
      startDateInput.value = formatDateForInput(startDate);

      for (let i = 0; i < 7; i++) {
        const dayDate = new Date(startDate);
        dayDate.setDate(startDate.getDate() + i);

        const dateISO = formatDateForInput(dayDate);
        const dayName = dayDate.toLocaleDateString('en-US', { weekday: 'short' });
        const monthDay = dayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

        // Create Day Column
        const col = document.createElement('div');
        col.className = 'day-column';

        col.innerHTML = `
          <div class="day-header">
            <div class="day-name">${dayName}</div>
            <div class="day-date">${monthDay}</div>
          </div>
        `;

        const blockTimeControls = document.createElement('div');
        blockTimeControls.className = 'block-time-controls';

        const startTimeInput = document.createElement('input');
        startTimeInput.id = `start-time-${dateISO}`;
        startTimeInput.type = 'time';
        startTimeInput.required = true;

        const startTimeLabel = document.createElement('label');
        startTimeLabel.htmlFor = startTimeInput.id;
        startTimeLabel.textContent = CHIPTranslation.t("ui23");

        const endTimeInput = document.createElement('input');
        endTimeInput.id = `end-time-${dateISO}`;
        endTimeInput.type = 'time';
        endTimeInput.required = true;

        const endTimeLabel = document.createElement('label');
        endTimeLabel.htmlFor = endTimeInput.id;
        endTimeLabel.textContent = CHIPTranslation.t("ui121");

        const blockTimeButton = document.createElement('button');
        blockTimeButton.className = 'block-time-btn';
        blockTimeButton.type = 'button';
        blockTimeButton.textContent = CHIPTranslation.t("ui122");
        blockTimeButton.addEventListener('click', () => {
          if (!startTimeInput.value) {
            startTimeInput.reportValidity();
            return;
          }
          if (!endTimeInput.value) {
            endTimeInput.reportValidity();
            return;
          }

          const startTime = formatTimeForDisplay(startTimeInput.value);
          const endTime = formatTimeForDisplay(endTimeInput.value);
          const startMinutes = timeToMinutes(startTime);
          const endMinutes = timeToMinutes(endTime);
          if (endMinutes <= startMinutes) {
            alert('End time must be after start time.');
            endTimeInput.focus();
            return;
          }

          const daySlots = customTimeSlots.get(dateISO) || new Map();
          const overlapsExistingSlot = [...daySlots.values()].some(slot =>
            startMinutes < slot.endMinutes && endMinutes > slot.startMinutes
          );
          if (overlapsExistingSlot) {
            alert('This time overlaps an existing blocked slot.');
            return;
          }

          const slotId = `${startTimeInput.value}-${endTimeInput.value}`;
          const appointmentKey = `${dateISO}|${slotId}`;
          daySlots.set(slotId, { id: slotId, startTime, endTime, startMinutes, endMinutes });
          customTimeSlots.set(dateISO, daySlots);
          confirmedAppointments.set(appointmentKey, '');
          renderCalendar(currentStartDate);
        });

        blockTimeControls.append(
          startTimeLabel,
          startTimeInput,
          endTimeLabel,
          endTimeInput,
          blockTimeButton
        );
        col.appendChild(blockTimeControls);

        const daySlots = [...(customTimeSlots.get(dateISO)?.values() || [])]
          .sort((a, b) => a.startMinutes - b.startMinutes);
        const customSlotList = document.createElement('div');
        customSlotList.className = 'custom-slot-list';
        daySlots.forEach(slot => {
          const appointmentKey = `${dateISO}|${slot.id}`;
          const isBlocked = confirmedAppointments.has(appointmentKey);
          const slotEntry = document.createElement('div');
          slotEntry.className = 'custom-slot-entry';
          const startLabel = document.createElement('span');
          startLabel.className = 'custom-slot-edge';
          startLabel.textContent = slot.startTime;
          slotEntry.appendChild(startLabel);

          const btn = document.createElement('button');
          btn.className = `time-slot custom-slot-block${isBlocked ? ' confirmed' : ''}`;
          btn.type = 'button';
          btn.setAttribute('aria-label', `${isBlocked ? 'Blocked off' : 'Free time'} from ${slot.startTime} to ${slot.endTime}`);
          const status = document.createElement('span');
          status.className = 'custom-slot-status';
          status.textContent = isBlocked ? CHIPTranslation.t("ui123") : CHIPTranslation.t("ui117");
          btn.appendChild(status);

          const description = confirmedAppointments.get(appointmentKey);
          if (description) {
            const descriptionLabel = document.createElement('span');
            descriptionLabel.className = 'appointment-description';
            descriptionLabel.textContent = description;
            btn.appendChild(descriptionLabel);
          }

          if (
            selectedAppointment &&
            selectedAppointment.dateISO === dateISO &&
            selectedAppointment.slotId === slot.id
          ) {
            btn.classList.add('selected');
          }

          btn.addEventListener('click', () => selectSlot(btn, dayDate, dateISO, slot));
          slotEntry.appendChild(btn);

          const endLabel = document.createElement('span');
          endLabel.className = 'custom-slot-edge';
          endLabel.textContent = slot.endTime;
          slotEntry.appendChild(endLabel);
          customSlotList.appendChild(slotEntry);
        });
        col.appendChild(customSlotList);

        calendarGrid.appendChild(col);
      }
    }

    function selectSlot(buttonElement, dateObj, dateISO, slot) {
      // Remove active class from all buttons
      document.querySelectorAll('.time-slot').forEach(b => b.classList.remove('selected'));
      buttonElement.classList.add('selected');

      const readableDate = dateObj.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });

      const appointmentKey = `${dateISO}|${slot.id}`;
      const isEditing = confirmedAppointments.has(appointmentKey);
      selectedAppointment = {
        dateISO,
        readableDate,
        slotId: slot.id,
        startTime: slot.startTime,
        endTime: slot.endTime,
        isEditing
      };
      selectionText.innerHTML = `${isEditing ? 'Editing' : 'Selected'}: <strong>${readableDate}</strong> from <strong>${slot.startTime}</strong> to <strong>${slot.endTime}</strong>`;
      appointmentDescription.value = isEditing ? confirmedAppointments.get(appointmentKey) : '';
      confirmBtn.textContent = isEditing ? CHIPTranslation.t("ui124") : CHIPTranslation.t("ui51");
      cancelTaskBtn.hidden = !isEditing;
      selectionBanner.style.display = 'flex';
    }

    // Event Listeners
    startDateInput.addEventListener('change', (e) => {
      if (e.target.value) {
        currentStartDate = parseInputDate(e.target.value);
        renderCalendar(currentStartDate);
      }
    });

    document.getElementById('prevWeek').addEventListener('click', () => {
      currentStartDate.setDate(currentStartDate.getDate() - 7);
      renderCalendar(currentStartDate);
    });

    document.getElementById('nextWeek').addEventListener('click', () => {
      currentStartDate.setDate(currentStartDate.getDate() + 7);
      renderCalendar(currentStartDate);
    });

    document.getElementById('todayBtn').addEventListener('click', () => {
      currentStartDate = new Date();
      renderCalendar(currentStartDate);
    });

    cancelTaskBtn.addEventListener('click', () => {
      if (!selectedAppointment?.isEditing) {
        return;
      }

      const { dateISO, slotId } = selectedAppointment;
      const appointmentKey = `${dateISO}|${slotId}`;
      confirmedAppointments.delete(appointmentKey);
      const daySlots = customTimeSlots.get(dateISO);
      daySlots?.delete(slotId);
      if (daySlots?.size === 0) {
        customTimeSlots.delete(dateISO);
      }

      selectedAppointment = null;
      confirmBtn.textContent = CHIPTranslation.t("ui51");
      cancelTaskBtn.hidden = true;
      selectionBanner.style.display = 'none';
      renderCalendar(currentStartDate);
    });

    confirmBtn.addEventListener('click', () => {
      if (selectedAppointment) {
        const description = appointmentDescription.value.trim();
        const appointmentKey = `${selectedAppointment.dateISO}|${selectedAppointment.slotId}`;
        confirmedAppointments.set(appointmentKey, description);
        alert(`${selectedAppointment.isEditing ? 'Appointment updated' : 'Appointment booked'} for ${selectedAppointment.readableDate} from ${selectedAppointment.startTime} to ${selectedAppointment.endTime}!`);
        selectedAppointment = null;
        confirmBtn.textContent = CHIPTranslation.t("ui51");
        cancelTaskBtn.hidden = true;
        selectionBanner.style.display = 'none';
        renderCalendar(currentStartDate);
      }
    });

    // Initial render
    renderCalendar(currentStartDate);
