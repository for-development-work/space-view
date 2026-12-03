# Project context
Idea: a website that shows the solar system in 3D from a first-person view on the Earth's surface. Location is read from GPS (assumed stationary unless "Dynamic" is chosen), then positions are computed with astronomy math over time. Camera follows the phone's gyroscope/compass like a phone camera. Includes the Moon and other moons, and (later) stars.
Roles: the user is the project DIRECTOR (gives feedback, tests on a phone); the AI is the technical lead (programmer/technical artist) and also acts as coworker/supervisor when suggesting ideas.
Method: staged build; stage 0 was a minimal prototype, then features were added in director-approved order.
Test device: Samsung, Android 9, Chrome. Phone portrait and landscape must both work.
Director working rules: if feedback could mean several things, apply only the most likely one or ask; do not change for several readings. Director tests outdoors; Sun alignment already matched the real Sun very closely (exposure setting added to help).
Chrome needs Site settings allowed for Motion sensors and Camera (NotAllowedError otherwise). Opening the file from disk works; the claude.ai preview frame blocks sensors/camera/network.