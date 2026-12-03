
// Form elements
const form = document.getElementById("profile-form");
const nameInput = document.getElementById("student-name");
const error = document.getElementById("error");
const heading = document.getElementById("heading");
const introText = document.getElementById("intro-text");
const submitButton = document.getElementById("submit-button");
const cancelLink = document.getElementById("cancel-link");

// Retrieve the existing profile and determine the page mode
const profile = CHIP.getProfile();
const editing = new URLSearchParams(location.search).get("edit") === "1";

// Handle onboarding and profile editing
if (profile && !editing) {
  location.replace("../index.html");

} else if (profile && editing) {
  nameInput.value = profile.name;

  // Assign translation keys for profile editing
  heading.setAttribute("data-translate", "updateProfile");
  introText.setAttribute("data-translate", "editProfileIntro");
  submitButton.setAttribute("data-translate", "saveChanges");

  cancelLink.hidden = false;

  CHIPTranslation.applyTranslations();
}

// Handle profile submission
form.addEventListener("submit", event => {
  event.preventDefault();
  error.hidden = true;

  try {
    CHIP.saveProfile(nameInput.value);
    location.replace("../index.html");

  } catch (err) {

    // Display the appropriate translated error message
    const errorKey = nameInput.value.trim()
      ? "profileSaveError"
      : "nameRequired";

    error.setAttribute("data-translate", errorKey);
    error.textContent = CHIPTranslation.t(errorKey);

    error.hidden = false;
    nameInput.focus();
  }
});
