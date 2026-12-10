document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = `message ${type}`;
    messageDiv.classList.remove("hidden");

    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  async function getActivities() {
    const response = await fetch("/activities");
    if (!response.ok) {
      throw new Error("Failed to load activities. Please try again later.");
    }
    return response.json();
  }

  async function renderActivities() {
    const activities = await getActivities();
    const selectedActivity = activitySelect.value;
    activitiesList.replaceChildren();
    activitySelect.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "-- Select an activity --";
    activitySelect.appendChild(placeholder);

    Object.entries(activities).forEach(([name, details]) => {
      const activityCard = document.createElement("div");
      activityCard.className = "activity-card";

      const heading = document.createElement("h4");
      heading.textContent = name;
      activityCard.appendChild(heading);

      const description = document.createElement("p");
      description.textContent = details.description;
      activityCard.appendChild(description);

      const schedule = document.createElement("p");
      const scheduleLabel = document.createElement("strong");
      scheduleLabel.textContent = "Schedule: ";
      schedule.append(scheduleLabel, document.createTextNode(details.schedule));
      activityCard.appendChild(schedule);

      const spotsLeft = details.max_participants - details.participants.length;
      const availability = document.createElement("p");
      const availabilityLabel = document.createElement("strong");
      availabilityLabel.textContent = "Availability: ";
      availability.append(availabilityLabel, document.createTextNode(`${spotsLeft} spots left`));
      activityCard.appendChild(availability);

      const participantsHeading = document.createElement("h5");
      participantsHeading.textContent = "Participants";
      activityCard.appendChild(participantsHeading);

      const participantList = document.createElement("ul");
      participantList.className = "participant-list";
      details.participants.forEach((email) => {
        const participant = document.createElement("li");
        const participantEmail = document.createElement("span");
        participantEmail.textContent = email;
        participant.appendChild(participantEmail);

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = "Remove";
        removeButton.setAttribute("aria-label", `Remove ${email} from ${name}`);
        removeButton.addEventListener("click", () => unregisterParticipant(name, email));
        participant.appendChild(removeButton);
        participantList.appendChild(participant);
      });
      activityCard.appendChild(participantList);
      activitiesList.appendChild(activityCard);

      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      activitySelect.appendChild(option);
    });

    activitySelect.value = selectedActivity;
  }

  async function refreshAfterChange(message) {
    try {
      await renderActivities();
      showMessage(message, "success");
    } catch (error) {
      console.error("Error refreshing activities:", error);
      showMessage(`${message} However, the activity list could not be refreshed.`, "error");
    }
  }

  async function unregisterParticipant(activity, email) {
    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(typeof result.detail === "string" ? result.detail : "Failed to unregister.");
      }
      await refreshAfterChange(result.message || "Unregistered successfully.");
    } catch (error) {
      console.error("Error unregistering participant:", error);
      showMessage(error.message || "Failed to unregister. Please try again.", "error");
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(typeof result.detail === "string" ? result.detail : "Failed to sign up.");
      }

      signupForm.reset();
      await refreshAfterChange(result.message || "Signed up successfully.");
    } catch (error) {
      console.error("Error signing up:", error);
      showMessage(error.message || "Failed to sign up. Please try again.", "error");
    }
  });

  // Initialize app
  renderActivities().catch((error) => {
    activitiesList.textContent = "Failed to load activities. Please try again later.";
    console.error("Error fetching activities:", error);
  });
});
