const form = document.getElementById("profile-form");
const nameInput = document.getElementById("student-name");
const error = document.getElementById("error");
const profile = CHIP.getProfile();
const editing = new URLSearchParams(location.search).get("edit") === "1";

if (profile && !editing) {
  location.replace("../index.html");
} else if (profile && editing) {
  nameInput.value = profile.name;
  document.getElementById("heading").setAttribute("data-translate", "ui103");
  document.getElementById("intro-text").setAttribute("data-translate", "ui104");
  document.getElementById("submit-button").setAttribute("data-translate", "ui105");
  document.getElementById("cancel-link").hidden = false;
}
form.addEventListener("submit", event => {
  event.preventDefault();
  error.hidden = true;
  try {
    CHIP.saveProfile(nameInput.value);
    location.replace("../index.html");
  } catch (err) {
    error.textContent = nameInput.value.trim() ? CHIPTranslation.t("ui106") : CHIPTranslation.t("ui107");
    error.hidden = false;
    nameInput.focus();
  }
});
