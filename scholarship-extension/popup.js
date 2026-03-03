// MENTOR NOTE: Change this URL to your Render URL once you deploy!
// For local testing, leave it as localhost.
const BACKEND_URL = "http://localhost:10000/generate"; 
// const BACKEND_URL = "https://your-vault-name.onrender.com/generate";

document.addEventListener('DOMContentLoaded', () => {
    const profileInput = document.getElementById('profile');
    const generateBtn = document.getElementById('generateBtn');
    const copyBtn = document.getElementById('copyBtn');
    const resultBox = document.getElementById('result');
    const statusDiv = document.getElementById('status');

    // 1. Load saved profile from browser memory so user doesn't retype it
    chrome.storage.local.get(['masterProfile'], function(result) {
        if (result.masterProfile) {
            profileInput.value = result.masterProfile;
        }
    });

    // Save profile to memory whenever they type
    profileInput.addEventListener('input', () => {
        chrome.storage.local.set({ masterProfile: profileInput.value });
    });

    // 2. The Core Action: Clicking Generate
    generateBtn.addEventListener('click', async () => {
        const profileData = profileInput.value.trim();
        
        if (!profileData) {
            showStatus("Error: Please fill out your Master Profile first.", "error");
            return;
        }

        // Get the active tab
        let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        // Execute script on the page to grab highlighted text
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            function: getHighlightedText,
        }, async (injectionResults) => {
            const highlightedText = injectionResults[0].result;

            if (!highlightedText || highlightedText.trim() === "") {
                showStatus("Error: You must highlight the scholarship prompt on the webpage first!", "error");
                return;
            }

            // 3. The Bridge: Send to Python Backend
            await fetchEssay(highlightedText, profileData);
        });
    });

    // 4. Copy to Clipboard
    copyBtn.addEventListener('click', () => {
        if (!resultBox.value) return;
        navigator.clipboard.writeText(resultBox.value).then(() => {
            const originalText = copyBtn.innerText;
            copyBtn.innerText = "Copied! ✅";
            setTimeout(() => { copyBtn.innerText = originalText; }, 2000);
        });
    });

    // --- Helper Functions ---

    // This function runs INSIDE the webpage, not the popup
    function getHighlightedText() {
        return window.getSelection().toString();
    }

    function showStatus(message, type) {
        statusDiv.innerText = message;
        statusDiv.className = type === "loading" ? "loading" : type === "success" ? "success" : "";
    }

    async function fetchEssay(prompt, profileData) {
        generateBtn.disabled = true;
        generateBtn.innerText = "Writing... (Takes ~10s) ⏳";
        showStatus("Connecting to AI...", "loading");
        resultBox.value = "";

        try {
            const response = await fetch(BACKEND_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: prompt, profile_data: profileData })
            });

            if (!response.ok) {
                throw new Error(`Server Error: ${response.status}`);
            }

            const data = await response.json();
            resultBox.value = data.essay;
            showStatus("Essay Generated!", "success");

        } catch (error) {
            showStatus(`Error: Could not connect to server. Is it running?`, "error");
            console.error(error);
        } finally {
            generateBtn.disabled = false;
            generateBtn.innerText = "Generate Essay from Highlighted Text";
        }
    }
});