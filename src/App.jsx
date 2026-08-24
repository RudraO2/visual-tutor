// src/App.jsx (Complete Modified Code)

import React, { useState, useEffect, useCallback, useRef } from 'react'; // Import useRef
import { useNavigate } from 'react-router-dom';
import './App.css'; // Make sure this path is correct
import MindMapViewer from './MindMapViewer'; // Make sure this path is correct
import ErrorBoundary from './ErrorBoundary';
import NodeQuiz from './NodeQuiz';
import ReviewQueue from './ReviewQueue';
import VisualizationViewer from './VisualizationViewer'; // Make sure this path is correct
import Chatbot from './Chatbot'; // Make sure this path is correct
import Groq from 'groq-sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { MINDMAP_SYSTEM_PROMPT, buildVisualizationPrompt, generateChatbotSystemPrompt, GROQ_MODEL } from './prompts';
import { validateMindMapData } from './graphLayout';

// --- API Configurations ---
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// --- API Key Status ---
const isGroqKeyMissing = !GROQ_API_KEY;
const isGeminiKeyMissing = !GEMINI_API_KEY;

// --- SDK Initializations ---
let groq = null;
let genAI = null;
let geminiModel = null;

if (!isGroqKeyMissing) {
    try {
        groq = new Groq({ apiKey: GROQ_API_KEY, dangerouslyAllowBrowser: true });
    } catch (error) {
        console.error("Error initializing Groq SDK:", error);
    }
} else {
    console.warn("Groq API Key (VITE_GROQ_API_KEY) not found.");
}

if (!isGeminiKeyMissing) {
    try {
        genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
        // Use a specific model name that supports the features you need
        geminiModel = genAI.getGenerativeModel({ model: "gemini-3.1-flash-lite-preview" }); 
    } catch (error) {
        console.error("Error initializing Gemini SDK:", error);
    }
} else {
    console.warn("Gemini API Key not provided or invalid.");
}

function App() {
    // --- State variables ---
    const [topic, setTopic] = useState('');
    // activeTopic only changes when a generation actually happens, unlike `topic`
    // which changes on every keystroke. Components are keyed off this instead of
    // `topic` so typing in the topic box mid-chat no longer discards the chat.
    const [activeTopic, setActiveTopic] = useState('');
    const [level, setLevel] = useState('Novice Explorer');
    const [isPlayful, setIsPlayful] = useState(false);
    const [mindMapData, setMindMapData] = useState({ nodes: [], edges: [] });
    const [isMapLoading, setIsMapLoading] = useState(false);
    const [mapError, setMapError] = useState(null);
    const [visualizationHtml, setVisualizationHtml] = useState('');
    const [isVisLoading, setIsVisLoading] = useState(false); // Controls visualization loading AND mind map clicking
    const [visError, setVisError] = useState(null);
    const [selectedNodeLabel, setSelectedNodeLabel] = useState('');
    const [selectedNodeSummary, setSelectedNodeSummary] = useState('');
    const [selectedNodeId, setSelectedNodeId] = useState('');
    const [isChatActive, setIsChatActive] = useState(false);
    const [chatbotSystemPrompt, setChatbotSystemPrompt] = useState('');
    // Bumped on every new mind-map generation or node click so an in-flight
    // request whose response lands after a newer one has started can recognize
    // it's stale and refuse to overwrite fresher state.
    const latestVisRequestId = useRef(0);
    // ---------------------

    // --- Navigation Hook ---
    const navigate = useNavigate();
    // ----------------------

    // --- ADDED: Ref for Visualization Container ---
    const visualizationContainerRef = useRef(null);
    // --- END ADDED ---

    // --- Redirect Logic ---
    useEffect(() => {
        const hasVisitedLanding = sessionStorage.getItem('visitedLanding');
        if (!hasVisitedLanding) {
            console.log("App mounted without visiting landing page first in this session. Redirecting to /");
            navigate('/', { replace: true });
        }
    }, [navigate]);
    // --- END: Redirect Logic ---

    // --- Theme Effect ---
    // Toggles a single class rather than overwriting body.className outright,
    // so it can't clobber classes anything else (a future feature, an
    // extension) might add to <body>.
    useEffect(() => {
        document.body.classList.toggle('theme-playful', isPlayful);
        document.body.classList.toggle('theme-focused', !isPlayful);
        return () => { document.body.classList.remove('theme-playful', 'theme-focused'); };
    }, [isPlayful]);
    // --------------------

    // --- API Key Warning Effect ---
    useEffect(() => {
        if (isGroqKeyMissing && !mapError) {
           setMapError("Groq API Key missing. Mind map generation disabled.");
        }
    }, [isGroqKeyMissing, mapError]);
    // ------------------------------

    // --- Card Definitions ---
     const gridCardDefinitions = [
        { id: 'mind-map', icon: '🧠', iconPlayful: '🤪', title: 'Mind Map', titlePlayful: 'Cosmic Map', description: 'Explore connections within [topic]. Click a node!', descriptionPlayful: 'Chart the constellations of [topic]! Click a node!', apiKeyMissing: isGroqKeyMissing, },
        { id: 'chatbot', icon: '💬', iconPlayful: '🤖', title: 'AI Tutor (Tanya)', titlePlayful: 'Adventure Guide (Tanya)', description: '', descriptionPlayful: '', apiKeyMissing: isGroqKeyMissing, }, // Chatbot also depends on Groq
        { id: 'visualization', icon: '💡', iconPlayful: '🧪', title: 'Visualization', titlePlayful: 'Idea Lab', apiKeyMissing: isGeminiKeyMissing, },
    ];
    // ----------------------

    // --- Callbacks ---
    const handleGenerateMindMap = useCallback(async (e) => {
        if (e) e.preventDefault();

        if (isGroqKeyMissing) { setMapError("Groq API Key missing."); return; }
        if (!groq) { setMapError("Configuration Error: Groq SDK failed to initialize."); return; }
        if (!topic.trim()) { setMapError('Please enter a topic.'); return; }

        console.log('Generating Mind Map for:', topic, 'Level:', level, 'Playful:', isPlayful);
        latestVisRequestId.current += 1; // invalidate any in-flight visualization request from the previous topic
        setActiveTopic(topic);
        setIsMapLoading(true);
        setMapError(null);
        setMindMapData({ nodes: [], edges: [] }); // Reset map data
        setVisualizationHtml(''); // Clear previous visualization
        setVisError(null); // Clear previous visualization error
        setSelectedNodeLabel(''); // Clear selected node
        setSelectedNodeSummary('');
        setSelectedNodeId('');
        setIsChatActive(true); // Activate chat for the new topic
        setChatbotSystemPrompt(generateChatbotSystemPrompt(topic, level, isPlayful)); // Set prompt

        try {
            const chatCompletion = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: MINDMAP_SYSTEM_PROMPT },
                    { role: "user", content: `Generate a mind map for the topic: ${topic}` }
                ],
                model: GROQ_MODEL,
                temperature: 0.3,
                stream: false, // Ensure stream is false for JSON format
                response_format: { type: "json_object" } // Request JSON output
            });
            const messageContent = chatCompletion.choices[0]?.message?.content;
            if (!messageContent) {
                throw new Error("No content received from Groq API for mind map.");
            }
            // Attempt to clean potential markdown fences (though response_format should prevent this)
            const cleanedJsonString = messageContent.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
            let jsonData;
            try {
                jsonData = JSON.parse(cleanedJsonString);
            } catch (parseError) {
                console.error("Raw Mindmap Content:", messageContent); // Log raw content on error
                throw new SyntaxError(`Failed to parse mind map JSON: ${parseError.message}`);
            }
            // Validate structure: unique ids, no dangling edges, single reachable root
            const validatedData = validateMindMapData(jsonData);
            setMindMapData(validatedData);
            console.log(`Mind Map generated: ${validatedData.nodes.length} nodes, ${validatedData.edges.length} edges.`);
        } catch (err) {
            console.error('Error during Mind Map generation (Groq):', err);
            setMapError(err.message || 'Failed to generate mind map.');
            setMindMapData({ nodes: [], edges: [] }); // Ensure reset on error
        } finally {
            setIsMapLoading(false);
        }
    }, [topic, level, isPlayful, isGroqKeyMissing]); // Removed groq from deps as it's initialized outside

    // --- MODIFIED: handleNodeClickGenerateVisualization ---
    const handleNodeClickGenerateVisualization = useCallback(async (nodeLabel, nodeSummary, nodeId) => {
        // Prevent triggering if already loading or Gemini key is missing
        if (isVisLoading || isGeminiKeyMissing) return;

        if (!geminiModel) { setVisError("Configuration Error: Gemini SDK failed to initialize."); return; }
        if (!topic || !nodeLabel) { setVisError("Please generate a map and click a node first."); return; }

        // --- Scroll into view BEFORE starting the load ---
        // Ensure the ref is attached before scrolling
        if (visualizationContainerRef.current) {
             visualizationContainerRef.current.scrollIntoView({
                 behavior: 'smooth',
                 block: 'start' // Scrolls so the top edge of the container aligns with the top of the viewport
             });
        }
        // ----------------------------------------------

        // Identifies this specific request so a response that resolves after a
        // newer request has started (new node click, or a fresh topic generation)
        // can detect it's stale and refuse to overwrite fresher state.
        const requestId = latestVisRequestId.current + 1;
        latestVisRequestId.current = requestId;
        const isStale = () => latestVisRequestId.current !== requestId;

        const fullConcept = `${topic}: ${nodeLabel}`;
        console.log('Generating Visualization for:', fullConcept);
        setIsVisLoading(true); // <<< SET LOADING STATE (disables map clicks)
        setVisError(null); // Clear previous error
        setVisualizationHtml(''); // Clear previous visualization
        setSelectedNodeLabel(nodeLabel);
        setSelectedNodeSummary(nodeSummary || '');
        setSelectedNodeId(nodeId || nodeLabel);

        try {
            const prompt = buildVisualizationPrompt(topic, nodeLabel, nodeSummary, level, isPlayful);
            const result = await geminiModel.generateContent(prompt);
            if (isStale()) return; // a newer request has since taken over; drop this response
            const response = await result.response;

            // Check for safety blocks
            if (response.promptFeedback?.blockReason) {
                throw new Error(`Visualization blocked due to: ${response.promptFeedback.blockReason}`);
            }

            const text = response.text();
            if (!text) {
                throw new Error("Empty response received from Gemini for visualization.");
            }
             // Clean potential markdown fences just in case
            const cleanedHtml = text.replace(/^```(?:html)?\s*|\s*```$/g, '').trim();
            if (isStale()) return;
            setVisualizationHtml(cleanedHtml);
        } catch (err) {
            if (isStale()) return;
            console.error('Error during Visualization generation (Gemini):', err);
            setVisError(err.message || 'Failed to generate visualization.');
            setVisualizationHtml(''); // Clear on error
        } finally {
            if (!isStale()) setIsVisLoading(false); // <<< CLEAR LOADING STATE (re-enables map clicks)
        }
    }, [topic, level, isPlayful, isGeminiKeyMissing, geminiModel, isVisLoading, visualizationContainerRef]);
    // ---------------

    // --- Render Logic Variables ---
    const displayTopic = topic.trim() || 'the Topic';
    // isAnythingLoading is still useful for general dimming/disabling elsewhere if needed
    const isAnythingLoading = isMapLoading || isVisLoading;
    // Disable main topic input/level/button if map is loading OR Groq key missing
    const disableMainControls = isMapLoading || isGroqKeyMissing;
    // Show the whole visualization section if a node was clicked, or it's loading, or content/error exists
    const showVisualizationSection = !!(selectedNodeLabel || isVisLoading || visualizationHtml || visError);
    // ----------------------------

    // --- Return Statement (JSX) ---
    return (
        <div className={`app-container`}>
            <h1>Visual-Tutor<span role="img" aria-label={isPlayful ? 'party popper' : 'robot'}>{isPlayful ? '🥳' : '🤖'}</span></h1>
            <ReviewQueue />

            {/* API Key Missing Errors */}
            {isGroqKeyMissing && <p className="error-message critical-error">⚠️ Groq API Key missing. Mind Map & Chatbot disabled.</p>}
            {isGeminiKeyMissing && <p className="error-message critical-error">⚠️ Gemini API Key missing. Visualization disabled.</p>}

            {/* Input Panel */}
            <form className="input-panel" onSubmit={handleGenerateMindMap}>
                <div className="form-group" style={{ flexGrow: 2 }}>
                    <label htmlFor="topic-input" className="input-label">Topic</label>
                    <input
                        type="text"
                        id="topic-input"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder={isGroqKeyMissing ? "Groq Key Missing" : "Enter topic..."}
                        aria-label="Learning Topic"
                        disabled={disableMainControls} // Use specific disable flag
                    />
                </div>
                <div className="form-group">
                    <label htmlFor="level-select" className="input-label">Level</label>
                    <select
                        id="level-select"
                        value={level}
                        onChange={(e) => setLevel(e.target.value)}
                        aria-label="Select Learning Level"
                        disabled={disableMainControls} // Use specific disable flag
                    >
                        <option value="Novice Explorer">{isPlayful ? '🌱 Space Cadet' : '🌱 Novice Explorer'}</option>
                        <option value="Curious Apprentice">{isPlayful ? '🧐 Star Gazer' : '🧐 Curious Apprentice'}</option>
                        <option value="Adept Scholar">{isPlayful ? '🎓 Galaxy Brain' : '🎓 Adept Scholar'}</option>
                        <option value="Wise Master">{isPlayful ? '🧙 Cosmic Sage' : '🧙 Wise Master'}</option>
                    </select>
                </div>
                <div className="button-container">
                    <span className="button-description">Click to see the magic!</span>
                    <button type="submit" className="submit-button" disabled={disableMainControls || !topic.trim()}>
                        {isMapLoading ? 'Generating...' : '✨ Generate Map ✨'}
                    </button>
                </div>
            </form>

            {/* Map Generation Error */}
            {mapError && !isGroqKeyMissing && <p className="error-message main-error">Mind Map Error: {mapError}</p>}

            {/* Theme Controls Panel */}
            <div className="controls-panel">
                <div className="switch-container">
                    <span className={`switch-label ${!isPlayful ? 'active' : ''}`}>Focused</span>
                    <label className="switch">
                        <input
                           type="checkbox"
                           checked={isPlayful}
                           onChange={() => setIsPlayful(!isPlayful)}
                           aria-label="Toggle Focused/Playful modes"
                           // Disable toggle if any API key is missing or map is loading
                           disabled={isGroqKeyMissing || isGeminiKeyMissing || isMapLoading}
                         />
                        <span className="slider"></span>
                    </label>
                    <span className={`switch-label ${isPlayful ? 'active' : ''}`}>Playful</span>
                </div>
            </div>

            {/* Content Grid (Mind Map & Chatbot) */}
            <div className="content-grid-two-cards" style={{ gridTemplateColumns: '1fr 1fr' }}>
                {gridCardDefinitions.slice(0, 2).map((card, index) => {
                    const baseTitle = isPlayful ? card.titlePlayful : card.title;
                    const currentTitle = baseTitle.replace('[topic]', displayTopic);
                    const currentIcon = isPlayful ? card.iconPlayful : card.icon;
                    const animationDelay = `${0.3 + index * 0.1}s`;
                    // Card is permanently disabled if its specific API key is missing
                    const isCardPermanentlyDisabled = card.apiKeyMissing;
                    // Dim the card if it's disabled OR if *any* API call is loading (unless it's the map loading its own data)
                    const cardIsMapLoadingItself = card.id === 'mind-map' && isMapLoading;
                    const dimCard = isCardPermanentlyDisabled || (isAnythingLoading && !cardIsMapLoadingItself);

                    // --- Determine if MindMap interaction should be temporarily disabled ---
                    // Disable clicks if the card is permanently disabled OR if visualization is currently loading
                    const disableMindMapInteraction = isCardPermanentlyDisabled || (card.id === 'mind-map' && isVisLoading);
                    // ----------------------------------------------------------------------

                    return (
                        <div key={card.id} className={`content-card ${isCardPermanentlyDisabled ? 'disabled-card' : ''}`} style={{ animationDelay, opacity: dimCard ? 0.6 : 1, position: 'relative' }}>
                            {/* Overlay for permanent disable */}
                            {isCardPermanentlyDisabled && <div className="api-key-missing-overlay">API Key Missing</div>}

                            {/* Card Header */}
                            <div className="card-header">
                                <span className="card-icon" role="img" aria-label={`${currentTitle} icon`}>{currentIcon}</span>
                                <h3 className="card-title">{currentTitle}</h3>
                            </div>

                            {/* Card Description (Mind Map only) */}
                            {card.id === 'mind-map' && (
                                <p className="card-description">
                                    {(isPlayful ? card.descriptionPlayful : card.description).replace('[topic]', displayTopic)}
                                </p>
                            )}

                            {/* Card Content Area */}
                            <div className="card-content-area" style={{ marginTop: card.id === 'mind-map' ? 'auto' : '0' }}> {/* Adjust margin */}
                                {card.id === 'mind-map' ? (
                                    <ErrorBoundary
                                        resetKey={activeTopic}
                                        fallbackTitle="Couldn't render this mind map"
                                        fallbackMessage="The generated map data didn't render correctly. Try generating it again."
                                    >
                                        <MindMapViewer
                                            key={activeTopic || 'initial-map'} // Re-mount only on generation, not every keystroke
                                            nodes={mindMapData.nodes}
                                            edges={mindMapData.edges}
                                            isLoading={isMapLoading} // Pass map's own loading state
                                            isDisabled={isCardPermanentlyDisabled} // Pass permanent disable state
                                            // --- MODIFIED: Conditionally disable onNodeClick ---
                                            onNodeClick={disableMindMapInteraction ? undefined : handleNodeClickGenerateVisualization}
                                            // --------------------------------------------------
                                        />
                                    </ErrorBoundary>
                                ) : card.id === 'chatbot' ? (
                                    <Chatbot
                                        key={activeTopic || 'initial-chat'} // Re-mount only on generation, not every keystroke
                                        isChatActive={isChatActive}
                                        systemPrompt={chatbotSystemPrompt}
                                        groq={groq} // Pass initialized Groq SDK
                                        displayTopic={displayTopic}
                                        isPlayful={isPlayful}
                                        isDisabled={isCardPermanentlyDisabled} // Chatbot also needs Groq key
                                    />
                                ) : null}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Visualization Section (Conditionally Rendered) */}
            {showVisualizationSection && (
                (() => {
                    const visCard = gridCardDefinitions.find(card => card.id === 'visualization');
                    if (!visCard) return null; // Should not happen, but safe guard
                    const isVisCardPermanentlyDisabled = visCard.apiKeyMissing;
                    const visCardTitle = isPlayful ? visCard.titlePlayful : visCard.title;
                    const visCardIcon = isPlayful ? visCard.iconPlayful : visCard.icon;

                    return (
                        // --- ADDED: ref to the container div ---
                        <div
                           ref={visualizationContainerRef} // Assign the ref here
                           className={`visualization-container content-card ${isVisCardPermanentlyDisabled ? 'disabled-card' : ''}`}
                        >
                            {/* Overlay for permanent disable */}
                            {isVisCardPermanentlyDisabled && <div className="api-key-missing-overlay">API Key Missing</div>}

                            {/* Card Header */}
                            <div className="card-header">
                                <span className="card-icon" role="img" aria-label={`${visCardTitle} icon`}>{visCardIcon}</span>
                                <h3 className="card-title">{selectedNodeLabel ? `${selectedNodeLabel} Visualization` : visCardTitle}</h3>
                            </div>

                            {/* Visualization Generation Error (Only show if not permanently disabled) */}
                            {visError && !isVisCardPermanentlyDisabled && <p className="error-message small">Visualization Error: {visError}</p>}

                            {/* Card Content Area for Visualization */}
                            <div className="card-content-area">
                                <VisualizationViewer
                                    htmlContent={visualizationHtml}
                                    isLoading={isVisLoading} // Pass visualization loading state
                                    error={visError} // Pass visualization error state
                                    isDisabled={isVisCardPermanentlyDisabled} // Pass permanent disable state
                                />
                            </div>

                            {!isVisCardPermanentlyDisabled && !isVisLoading && visualizationHtml && (
                                <NodeQuiz
                                    groq={groq}
                                    topic={activeTopic}
                                    nodeId={selectedNodeId}
                                    nodeLabel={selectedNodeLabel}
                                    nodeSummary={selectedNodeSummary}
                                    isDisabled={isGroqKeyMissing}
                                />
                            )}
                        </div>
                    );
                })() // Immediately invoke the function
            )}
        </div> // End app-container
    );
    // -----------------------------
}

export default App;
