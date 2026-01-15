document.addEventListener('DOMContentLoaded', () => {
    const uploadForm = document.getElementById('uploadForm');
    const audioFile = document.getElementById('audioFile');
    const uploadArea = document.getElementById('uploadArea');
    const fileInfo = document.getElementById('fileInfo');
    const fileName = document.getElementById('fileName');
    const fileSize = document.getElementById('fileSize');
    const removeFile = document.getElementById('removeFile');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const loadingSection = document.getElementById('loadingSection');
    const resultsSection = document.getElementById('resultsSection');
    const errorSection = document.getElementById('errorSection');
    const uploadSection = document.getElementById('uploadSection');
    const newAnalysisBtn = document.getElementById('newAnalysisBtn');
    const tryAgainBtn = document.getElementById('tryAgainBtn');
    const downloadPdfBtn = document.getElementById('downloadPdfBtn');
    const sendRemindersBtn = document.getElementById('sendRemindersBtn');
    
    // Authentication elements
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const userInfo = document.getElementById('userInfo');
    const userAvatar = document.getElementById('userAvatar');
    const userName = document.getElementById('userName');
    
    let currentMeetingData = null;
    let currentUser = null;
    let editedSummary = null; // Store edited summary

    // Authentication Functions
    function handleAuthStateChange(user) {
        currentUser = user;
        if (user) {
            // User is signed in
            loginBtn.style.display = 'none';
            userInfo.style.display = 'flex';
            userAvatar.src = user.photoURL || 'https://via.placeholder.com/32';
            userName.textContent = user.displayName || user.email;
            
            console.log('User signed in:', user.email);
        } else {
            // User is signed out
            loginBtn.style.display = 'flex';
            userInfo.style.display = 'none';
            currentUser = null;
            
            // Clear user-specific data
            clearUserData();
            
            console.log('User signed out');
        }
    }

    async function handleLogin() {
        try {
            const result = await window.signInWithPopup(window.auth, window.googleProvider);
            console.log('Login successful:', result.user.email);
        } catch (error) {
            console.error('Login error:', error);
            alert('Login failed: ' + error.message);
        }
    }

    async function handleLogout() {
        try {
            await window.signOut(window.auth);
            console.log('Logout successful');
        } catch (error) {
            console.error('Logout error:', error);
            alert('Logout failed: ' + error.message);
        }
    }

    // Get authentication token for API calls
    async function getAuthToken() {
        if (!currentUser) {
            throw new Error('User not authenticated');
        }
        return await currentUser.getIdToken();
    }

    // Clear user-specific data when logging out
    function clearUserData() {
        // Clear meeting data
        userMeetings = [];
        filteredMeetings = [];
        currentMeetingData = null;
        
        // Clear history UI
        historyGrid.innerHTML = '';
        historyGrid.style.display = 'none';
        historyEmpty.style.display = 'none';
        historyLoading.style.display = 'none';
        
        // Clear search and filters
        historySearch.value = '';
        historyTypeFilter.value = 'all';
        
        // Navigate back to upload section
        navigateToUploadSection();
        
        // Reset header stats
        document.getElementById('sessionCount').textContent = '0';
        document.getElementById('minutesCount').textContent = '0';
    }

    // Navigate to upload section and update nav
    function navigateToUploadSection() {
        // Remove active from all nav items
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        // Add active to upload (first nav item)
        document.querySelector('.nav-item').classList.add('active');
        
        // Hide all sections
        uploadSection.style.display = 'block';
        historySection.style.display = 'none';
        resultsSection.style.display = 'none';
        loadingSection.style.display = 'none';
        errorSection.style.display = 'none';
        
        // Reset upload form
        uploadForm.reset();
        resetFileDisplay();
    }

    // History elements
    const historySection = document.getElementById('historySection');
    const historyGrid = document.getElementById('historyGrid');
    const historyLoading = document.getElementById('historyLoading');
    const historyEmpty = document.getElementById('historyEmpty');
    const refreshHistory = document.getElementById('refreshHistory');
    const historySearch = document.getElementById('historySearch');
    const historyTypeFilter = document.getElementById('historyTypeFilter');

    let userMeetings = [];
    let filteredMeetings = [];

    // Set up authentication listeners
    window.onAuthStateChanged(window.auth, handleAuthStateChange);
    loginBtn.addEventListener('click', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);

    // Navigation functionality
    function setupNavigation() {
        const navItems = document.querySelectorAll('.nav-item');

        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();

                // Remove active class from all nav items
                navItems.forEach(nav => nav.classList.remove('active'));
                // Add active class to clicked item
                item.classList.add('active');

                // Hide all sections
                uploadSection.style.display = 'none';
                historySection.style.display = 'none';
                resultsSection.style.display = 'none';
                loadingSection.style.display = 'none';
                errorSection.style.display = 'none';

                // Get section from data attribute
                const sectionName = item.dataset.section;

                // Show the selected section
                if (sectionName === 'upload') {
                    uploadSection.style.display = 'block';
                } else if (sectionName === 'history') {
                    historySection.style.display = 'block';
                    // Load data for history section
                    if (currentUser) {
                        loadUserHistory();
                    }
                }
            });
        });
    }

    // History functions
    async function loadUserHistory() {
        if (!currentUser) return;

        try {
            historyLoading.style.display = 'block';
            historyGrid.style.display = 'none';
            historyEmpty.style.display = 'none';

            const token = await getAuthToken();
            const response = await fetch('/api/meetings', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to load meetings');
            }

            const data = await response.json();
            userMeetings = data.meetings || [];
            filteredMeetings = [...userMeetings];
            
            historyLoading.style.display = 'none';
            
            if (userMeetings.length === 0) {
                historyEmpty.style.display = 'block';
            } else {
                historyGrid.style.display = 'grid';
                renderMeetingsGrid();
            }

        } catch (error) {
            console.error('Error loading history:', error);
            historyLoading.style.display = 'none';
            historyEmpty.style.display = 'block';
        }
    }

    function renderMeetingsGrid() {
        historyGrid.innerHTML = '';

        filteredMeetings.forEach(meeting => {
            const card = createMeetingCard(meeting);
            historyGrid.appendChild(card);
        });
    }

    function createMeetingCard(meeting) {
        const card = document.createElement('div');
        card.className = 'history-card';
        card.onclick = () => openMeetingDetails(meeting);

        const date = new Date(meeting.timestamp);
        const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

        const summary = meeting.analysis?.summary || 'No summary available';
        const truncatedSummary = summary.length > 150 ? summary.substring(0, 150) + '...' : summary;

        card.innerHTML = `
            <div class="history-card-header">
                <div>
                    <div class="history-card-title">${meeting.fileName}</div>
                    <div class="history-card-date">${formattedDate}</div>
                </div>
                <div class="history-card-menu">
                    <button class="menu-btn" onclick="deleteMeeting(event, '${meeting.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="history-card-meta">
                <div class="meta-item">
                    <i class="fas fa-clock"></i>
                    <span>${meeting.metadata?.duration || 'Unknown'}</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-users"></i>
                    <span>${meeting.metadata?.participantCount || 0} participants</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-tasks"></i>
                    <span>${meeting.metadata?.actionItemCount || 0} actions</span>
                </div>
            </div>
            <div class="history-card-summary">${truncatedSummary}</div>
            <div class="history-card-tags">
                <span class="tag type-${meeting.metadata?.meetingType || 'other'}">${(meeting.metadata?.meetingType || 'other').replace('-', ' ')}</span>
                <span class="tag sentiment-${meeting.metadata?.sentiment || 'neutral'}">${meeting.metadata?.sentiment || 'neutral'}</span>
            </div>
        `;

        return card;
    }

    function openMeetingDetails(meeting) {
        // Set current meeting data and display results
        currentMeetingData = meeting.analysis;
        displayResults(meeting.analysis);
        
        // Switch to upload section to show results
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        document.querySelector('.nav-item').classList.add('active'); // First nav item (Upload)
        
        historySection.style.display = 'none';
        uploadSection.style.display = 'none';
        resultsSection.style.display = 'block';
    }

    async function deleteMeeting(event, meetingId) {
        event.stopPropagation();
        
        if (!confirm('Are you sure you want to delete this meeting?')) {
            return;
        }

        try {
            const token = await getAuthToken();
            const response = await fetch(`/api/meetings/${meetingId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                // Remove from local arrays
                userMeetings = userMeetings.filter(m => m.id !== meetingId);
                filteredMeetings = filteredMeetings.filter(m => m.id !== meetingId);
                
                // Re-render grid
                if (filteredMeetings.length === 0) {
                    historyGrid.style.display = 'none';
                    historyEmpty.style.display = 'block';
                } else {
                    renderMeetingsGrid();
                }
            } else {
                alert('Failed to delete meeting');
            }
        } catch (error) {
            console.error('Error deleting meeting:', error);
            alert('Failed to delete meeting');
        }
    }

    function filterMeetings() {
        const searchTerm = historySearch.value.toLowerCase();
        const typeFilter = historyTypeFilter.value;

        filteredMeetings = userMeetings.filter(meeting => {
            const matchesSearch = !searchTerm || 
                meeting.fileName.toLowerCase().includes(searchTerm) ||
                (meeting.analysis?.summary || '').toLowerCase().includes(searchTerm);
            
            const matchesType = typeFilter === 'all' || 
                meeting.metadata?.meetingType === typeFilter;

            return matchesSearch && matchesType;
        });

        if (filteredMeetings.length === 0 && userMeetings.length > 0) {
            historyGrid.innerHTML = '<div class="empty-state"><h3>No meetings match your search</h3></div>';
        } else {
            renderMeetingsGrid();
        }
    }

    // Global function for upload button in empty state
    window.showUploadSection = function() {
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        document.querySelector('.nav-item').classList.add('active');
        
        historySection.style.display = 'none';
        uploadSection.style.display = 'block';
    };


    // Set up navigation and history event listeners
    setupNavigation();
    refreshHistory.addEventListener('click', loadUserHistory);
    historySearch.addEventListener('input', filterMeetings);
    historyTypeFilter.addEventListener('change', filterMeetings);

    // Drag and drop functionality
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadArea.addEventListener(eventName, highlight, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, unhighlight, false);
    });

    function highlight() {
        uploadArea.classList.add('dragover');
    }

    function unhighlight() {
        uploadArea.classList.remove('dragover');
    }

    uploadArea.addEventListener('drop', handleDrop, false);
    uploadArea.addEventListener('click', () => audioFile.click());

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files.length > 0) {
            audioFile.files = files;
            handleFile(files[0]);
        }
    }

    audioFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleFile(file);
        } else {
            resetFileDisplay();
        }
    });

    function handleFile(file) {
        fileName.textContent = file.name;
        fileSize.textContent = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
        fileInfo.style.display = 'block';
        analyzeBtn.disabled = false;
        
        // Update icon based on file type
        const iconElement = fileInfo.querySelector('i');
        if (file.type.startsWith('video/')) {
            iconElement.className = 'fas fa-file-video';
        } else {
            iconElement.className = 'fas fa-file-audio';
        }
    }

    function resetFileDisplay() {
        fileName.textContent = 'No file selected';
        fileSize.textContent = '0 MB';
        fileInfo.style.display = 'none';
        analyzeBtn.disabled = true;
    }

    // Initialize email display on page load
    document.addEventListener('DOMContentLoaded', () => {
        renderEmailsList();
        updateEmailsDisplay();
    });

    removeFile.addEventListener('click', (e) => {
        e.stopPropagation();
        uploadForm.reset();
        resetFileDisplay();
    });

    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Check if user is authenticated
        if (!currentUser) {
            showError('Please sign in to analyze meetings');
            return;
        }
        
        const file = audioFile.files[0];
        if (!file) {
            showError('Please select an audio file');
            return;
        }

        const formData = new FormData();
        formData.append('audio', file);

        uploadSection.style.display = 'none';
        loadingSection.style.display = 'block';
        errorSection.style.display = 'none';
        resultsSection.style.display = 'none';
        
        // Animate progress bar
        const progressFill = document.getElementById('progressFill');
        progressFill.style.width = '0%';
        setTimeout(() => {
            progressFill.style.transition = 'width 2s ease-in-out';
            progressFill.style.width = '85%';
        }, 100);
        
        // Update loading text based on file type
        const isVideo = file.type.startsWith('video/');
        document.getElementById('loadingText').textContent = isVideo 
            ? 'Extracting audio from video and analyzing...' 
            : 'Analyzing your meeting audio...';
        document.getElementById('loadingSubtext').textContent = isVideo
            ? 'First extracting audio, then processing with AI. This may take a bit longer.'
            : 'This may take a few moments depending on the length of your recording';

        try {
            // Get authentication token
            const token = await getAuthToken();
            
            const response = await fetch('/api/analyze-meeting', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to analyze meeting');
            }

            currentMeetingData = data;
            displayResults(data);
        } catch (error) {
            showError(error.message);
        }
    });

    function displayResults(data) {
        loadingSection.style.display = 'none';
        resultsSection.style.display = 'block';
        
        // Update header stats
        updateHeaderStats();
        
        // Update key metrics
        updateMetrics(data);

        const transcriptDiv = document.getElementById('transcript');
        if (data.transcript) {
            transcriptDiv.innerHTML = data.transcript.split('\n')
                .filter(line => line.trim())
                .map(line => `<p>${line}</p>`)
                .join('');
        } else {
            transcriptDiv.innerHTML = '<p style="color: #999;">No transcript available</p>';
        }

        const summaryDiv = document.getElementById('summary');
        summaryDiv.textContent = data.summary || 'No summary available';
        editedSummary = data.summary; // Initialize with original summary

        // Add focus/blur effects for better UX
        summaryDiv.addEventListener('focus', function() {
            this.style.backgroundColor = '#f0f9ff';
            this.style.border = '1px solid #3b82f6';
        });

        summaryDiv.addEventListener('blur', function() {
            this.style.backgroundColor = 'transparent';
            this.style.border = '1px solid transparent';
            editedSummary = this.textContent; // Save edited content
        });

        summaryDiv.addEventListener('input', function() {
            editedSummary = this.textContent; // Update on every change
        });

        const keyPointsList = document.getElementById('keyPoints');
        keyPointsList.innerHTML = '';
        if (data.key_points && data.key_points.length > 0) {
            data.key_points.forEach(point => {
                const li = document.createElement('li');
                li.textContent = point;
                keyPointsList.appendChild(li);
            });
        } else {
            keyPointsList.innerHTML = '<li>No key points identified</li>';
        }

        const actionItemsDiv = document.getElementById('actionItems');
        actionItemsDiv.innerHTML = '';
        if (data.action_items && data.action_items.length > 0) {
            data.action_items.forEach(item => {
                const itemDiv = document.createElement('div');
                itemDiv.className = 'action-item';
                const priorityClass = item.priority ? item.priority.toLowerCase().replace(' ', '-') : 'not-specified';
                itemDiv.innerHTML = `
                    <div class="action-item-header">
                        <div class="action-item-task">${item.task}</div>
                        <span class="priority-badge ${priorityClass}">${item.priority || 'Not specified'}</span>
                    </div>
                    ${item.context ? `<div class="action-item-context">${item.context}</div>` : ''}
                    <div class="action-item-details">
                        <span>👤 ${item.assigned_to}</span>
                        <span>📅 ${item.due_date}</span>
                    </div>
                `;
                actionItemsDiv.appendChild(itemDiv);
            });
        } else {
            actionItemsDiv.innerHTML = '<p style="color: #999;">No action items identified</p>';
        }

        const decisionsList = document.getElementById('decisions');
        decisionsList.innerHTML = '';
        if (data.decisions && data.decisions.length > 0) {
            data.decisions.forEach(decision => {
                const li = document.createElement('li');
                li.textContent = decision;
                decisionsList.appendChild(li);
            });
        } else {
            decisionsList.innerHTML = '<li>No decisions recorded</li>';
        }

        const participantsDiv = document.getElementById('participants');
        participantsDiv.innerHTML = '';
        if (data.participants && data.participants.length > 0) {
            data.participants.forEach(participant => {
                const badge = document.createElement('span');
                badge.className = 'participant-badge';
                badge.textContent = participant;
                participantsDiv.appendChild(badge);
            });
        } else {
            participantsDiv.innerHTML = '<span class="participant-badge">No participants identified</span>';
        }

        const meetingTypeSpan = document.getElementById('meetingType');
        const meetingType = data.meeting_type || 'other';
        meetingTypeSpan.textContent = meetingType.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        
        const followUpSpan = document.getElementById('followUp');
        followUpSpan.textContent = data.follow_up_required ? 'Required' : 'Not Required';
        followUpSpan.className = `detail-value ${data.follow_up_required ? 'text-red-600' : 'text-green-600'}`;
        
        const topicsDiv = document.getElementById('topicsDiscussed');
        topicsDiv.innerHTML = '';
        if (data.topics_discussed && data.topics_discussed.length > 0) {
            data.topics_discussed.forEach(topic => {
                const badge = document.createElement('span');
                badge.className = 'topic-badge';
                badge.textContent = topic;
                topicsDiv.appendChild(badge);
            });
        } else {
            topicsDiv.innerHTML = '<span class="topic-badge">No specific topics identified</span>';
        }
        
        const risksList = document.getElementById('risksIdentified');
        risksList.innerHTML = '';
        if (data.risks_identified && data.risks_identified.length > 0) {
            data.risks_identified.forEach(risk => {
                const li = document.createElement('li');
                li.textContent = risk;
                risksList.appendChild(li);
            });
        } else {
            risksList.innerHTML = '<li style="border-left-color: #28a745; background: #d1fae5; color: #065f46;">No risks or concerns identified</li>';
        }

        document.getElementById('nextSteps').textContent = data.next_steps || 'No next steps defined';
        
        // Handle visual insights for video analysis
        if (data.visual_insights) {
            document.getElementById('visualInsightsCard').style.display = 'block';
            
            // Engagement level
            const engagementSpan = document.getElementById('engagementLevel');
            engagementSpan.textContent = (data.visual_insights.engagement_level || 'medium').charAt(0).toUpperCase() + 
                                       (data.visual_insights.engagement_level || 'medium').slice(1);
            engagementSpan.className = `engagement-badge ${data.visual_insights.engagement_level || 'medium'}`;
            
            // Screen shares
            const screenSharesList = document.getElementById('screenShares');
            screenSharesList.innerHTML = '';
            if (data.visual_insights.screen_shares && data.visual_insights.screen_shares.length > 0) {
                data.visual_insights.screen_shares.forEach(share => {
                    const li = document.createElement('li');
                    li.textContent = share;
                    screenSharesList.appendChild(li);
                });
            } else {
                screenSharesList.innerHTML = '<li>No screen shares detected</li>';
            }
            
            // Presentations
            const presentationsList = document.getElementById('presentations');
            presentationsList.innerHTML = '';
            if (data.visual_insights.presentations && data.visual_insights.presentations.length > 0) {
                data.visual_insights.presentations.forEach(presentation => {
                    const li = document.createElement('li');
                    li.textContent = presentation;
                    presentationsList.appendChild(li);
                });
            } else {
                presentationsList.innerHTML = '<li>No presentations detected</li>';
            }
            
            // Non-verbal cues
            const nonVerbalList = document.getElementById('nonVerbalCues');
            nonVerbalList.innerHTML = '';
            if (data.visual_insights.non_verbal_cues && data.visual_insights.non_verbal_cues.length > 0) {
                data.visual_insights.non_verbal_cues.forEach(cue => {
                    const li = document.createElement('li');
                    li.textContent = cue;
                    nonVerbalList.appendChild(li);
                });
            } else {
                nonVerbalList.innerHTML = '<li>No significant non-verbal cues</li>';
            }
            
            // Notable moments
            const notableMomentsDiv = document.getElementById('notableMoments');
            notableMomentsDiv.innerHTML = '';
            if (data.visual_insights.notable_moments && data.visual_insights.notable_moments.length > 0) {
                data.visual_insights.notable_moments.forEach(moment => {
                    const momentDiv = document.createElement('div');
                    momentDiv.className = 'timeline-item';
                    momentDiv.innerHTML = `
                        <span class="timeline-timestamp">${moment.timestamp}</span>
                        <span class="timeline-description">${moment.description}</span>
                    `;
                    notableMomentsDiv.appendChild(momentDiv);
                });
            } else {
                notableMomentsDiv.innerHTML = '<div class="timeline-item"><span>No notable visual moments</span></div>';
            }
        } else {
            document.getElementById('visualInsightsCard').style.display = 'none';
        }
        
        // Setup modal functionality
        setupModalHandlers();
        
        // Setup priority filters
        setupPriorityFilters(data.action_items || []);
    }
    
    function updateHeaderStats() {
        const sessionCount = document.getElementById('sessionCount');
        const minutesCount = document.getElementById('minutesCount');
        
        // Simple increment for demo - in real app this would come from backend
        sessionCount.textContent = parseInt(sessionCount.textContent) + 1;
        
        if (currentMeetingData && currentMeetingData.duration) {
            const durationMatch = currentMeetingData.duration.match(/\d+/);
            if (durationMatch) {
                const minutes = parseInt(durationMatch[0]);
                minutesCount.textContent = parseInt(minutesCount.textContent) + minutes;
            }
        }
    }
    
    function updateMetrics(data) {
        // Duration
        document.getElementById('duration').textContent = data.duration || '--';
        
        // Participant count
        const participantCount = data.participants ? data.participants.length : 0;
        document.getElementById('participantCount').textContent = participantCount || '--';
        
        // Action items count
        const actionItemCount = data.action_items ? data.action_items.length : 0;
        document.getElementById('actionItemCount').textContent = actionItemCount || '--';
        
        // Sentiment
        const sentiment = (data.sentiment || 'neutral').toLowerCase();
        const sentimentElement = document.getElementById('sentiment');
        const sentimentIcon = document.getElementById('sentimentIcon');
        
        sentimentElement.textContent = sentiment.charAt(0).toUpperCase() + sentiment.slice(1);
        
        // Update sentiment icon
        sentimentIcon.className = `metric-icon sentiment-icon ${sentiment}`;
        const iconMap = {
            positive: 'fas fa-smile',
            negative: 'fas fa-frown',
            mixed: 'fas fa-meh',
            neutral: 'fas fa-meh'
        };
        sentimentIcon.querySelector('i').className = iconMap[sentiment] || 'fas fa-meh';
    }
    
    function setupModalHandlers() {
        const modal = document.getElementById('expandModal');
        const modalBody = document.getElementById('modalBody');
        const modalTitle = document.getElementById('modalTitle');
        const modalClose = document.getElementById('modalClose');
        
        // Expand buttons
        document.querySelectorAll('.expand-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const target = btn.dataset.target;
                const sourceElement = document.getElementById(target);
                
                if (sourceElement) {
                    modalTitle.textContent = btn.closest('.card-header').querySelector('h3').textContent;
                    modalBody.innerHTML = sourceElement.outerHTML;
                    modal.style.display = 'flex';
                }
            });
        });
        
        // Close modal
        modalClose.addEventListener('click', () => {
            modal.style.display = 'none';
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    }
    
    function setupPriorityFilters(actionItems) {
        const filterButtons = document.querySelectorAll('.filter-btn');
        const actionItemsContainer = document.getElementById('actionItems');
        
        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove active from all buttons
                filterButtons.forEach(b => b.classList.remove('active'));
                // Add active to clicked button
                btn.classList.add('active');
                
                const priority = btn.dataset.priority;
                filterActionItems(actionItems, priority);
            });
        });
        
        function filterActionItems(items, priority) {
            actionItemsContainer.innerHTML = '';
            
            const filteredItems = priority === 'all' 
                ? items 
                : items.filter(item => {
                    const itemPriority = (item.priority || 'not specified').toLowerCase();
                    return itemPriority === priority || (priority === 'not-specified' && itemPriority === 'not specified');
                });
            
            if (filteredItems.length > 0) {
                filteredItems.forEach(item => {
                    const itemDiv = document.createElement('div');
                    itemDiv.className = 'action-item';
                    const priorityClass = item.priority ? item.priority.toLowerCase().replace(' ', '-') : 'not-specified';
                    itemDiv.innerHTML = `
                        <div class="action-item-header">
                            <div class="action-item-task">${item.task}</div>
                            <span class="priority-badge ${priorityClass}">${item.priority || 'Not specified'}</span>
                        </div>
                        ${item.context ? `<div class="action-item-context">${item.context}</div>` : ''}
                        <div class="action-item-details">
                            <span>👤 ${item.assigned_to}</span>
                            <span>📅 ${item.due_date}</span>
                        </div>
                    `;
                    actionItemsContainer.appendChild(itemDiv);
                });
            } else {
                actionItemsContainer.innerHTML = '<p style="color: #999; text-align: center; padding: 2rem;">No action items for this priority level</p>';
            }
        }
    }

    function showError(message) {
        loadingSection.style.display = 'none';
        uploadSection.style.display = 'none';
        errorSection.style.display = 'block';
        document.getElementById('errorMessage').textContent = message;
    }

    newAnalysisBtn.addEventListener('click', resetForm);
    tryAgainBtn.addEventListener('click', resetForm);

    function resetForm() {
        uploadForm.reset();
        resetFileDisplay();
        uploadSection.style.display = 'block';
        loadingSection.style.display = 'none';
        resultsSection.style.display = 'none';
        errorSection.style.display = 'none';
        currentMeetingData = null;
        editedSummary = null; // Reset edited summary
    }

    downloadPdfBtn.addEventListener('click', () => {
        if (!currentMeetingData) return;
        generatePDF(currentMeetingData);
    });

    function generatePDF(data) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        let yPosition = 20;
        const lineHeight = 7;
        const pageHeight = 280;
        const leftMargin = 20;
        const rightMargin = 190;
        const contentWidth = rightMargin - leftMargin;
        let pageNumber = 1;

        // Helper function to add header and footer
        function addHeaderFooter() {
            // Header - Colored banner
            doc.setFillColor(59, 130, 246); // Blue color
            doc.rect(0, 0, 210, 15, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.text('Meeting Analytics Report', leftMargin, 10);

            // Footer
            doc.setTextColor(150, 150, 150);
            doc.setFontSize(8);
            doc.setFont('helvetica', 'normal');
            doc.text(`Page ${pageNumber}`, 105, 290, { align: 'center' });
            doc.text(`Generated on ${new Date().toLocaleDateString()}`, leftMargin, 290);
            doc.text('AI Meeting Summarizer', 190, 290, { align: 'right' });

            // Reset to default
            doc.setTextColor(0, 0, 0);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
        }

        // Helper function to draw section separator
        function drawSectionSeparator() {
            doc.setDrawColor(59, 130, 246);
            doc.setLineWidth(0.5);
            doc.line(leftMargin, yPosition - 3, rightMargin, yPosition - 3);
        }

        // Helper function to check and add new page
        function checkAndAddPage(spaceNeeded = 20) {
            if (yPosition > pageHeight - spaceNeeded) {
                doc.addPage();
                pageNumber++;
                addHeaderFooter();
                yPosition = 25;
                return true;
            }
            return false;
        }

        // Add header/footer to first page
        addHeaderFooter();
        yPosition = 25;
        
        // Title Section
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(31, 41, 55);
        doc.text('Meeting Summary', leftMargin, yPosition);
        yPosition += 10;

        // Date and info
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text(`Report generated: ${new Date().toLocaleString()}`, leftMargin, yPosition);
        doc.setTextColor(0, 0, 0);
        yPosition += 15;

        // Meeting Details Section
        drawSectionSeparator();
        yPosition += 5;
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(59, 130, 246);
        doc.text('Meeting Details', leftMargin, yPosition);
        doc.setTextColor(0, 0, 0);
        yPosition += 10;

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Duration: ${data.duration || 'Not specified'}`, leftMargin, yPosition);
        yPosition += lineHeight;
        doc.text(`Type: ${data.meeting_type || 'Other'}`, leftMargin, yPosition);
        yPosition += lineHeight;
        doc.text(`Sentiment: ${data.sentiment || 'Neutral'}`, leftMargin, yPosition);
        yPosition += lineHeight;
        doc.text(`Follow-up Required: ${data.follow_up_required ? 'Yes' : 'No'}`, leftMargin, yPosition);
        yPosition += 12;
        
        // Participants Section
        if (data.participants && data.participants.length > 0) {
            checkAndAddPage(25);
            drawSectionSeparator();
            yPosition += 5;
            doc.setFontSize(16);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(59, 130, 246);
            doc.text('Participants', leftMargin, yPosition);
            doc.setTextColor(0, 0, 0);
            yPosition += 10;

            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            const participantsText = data.participants.join(', ');
            const participantLines = doc.splitTextToSize(participantsText, contentWidth);
            participantLines.forEach(line => {
                checkAndAddPage();
                doc.text(line, leftMargin, yPosition);
                yPosition += lineHeight;
            });
            yPosition += 8;
        }
        
        // Executive Summary Section - Use edited summary if available
        const summaryToUse = editedSummary || data.summary;
        if (summaryToUse) {
            checkAndAddPage(30);
            drawSectionSeparator();
            yPosition += 5;
            doc.setFontSize(16);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(59, 130, 246);
            doc.text('Executive Summary', leftMargin, yPosition);
            doc.setTextColor(0, 0, 0);
            yPosition += 10;

            // Add background for summary
            doc.setFillColor(243, 244, 246);
            const summaryLines = doc.splitTextToSize(summaryToUse, contentWidth - 10);
            const summaryHeight = summaryLines.length * lineHeight + 6;
            doc.roundedRect(leftMargin - 2, yPosition - 5, contentWidth + 4, summaryHeight, 2, 2, 'F');

            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            summaryLines.forEach(line => {
                checkAndAddPage();
                doc.text(line, leftMargin + 3, yPosition);
                yPosition += lineHeight;
            });
            yPosition += 10;
        }
        
        // Key Discussion Points Section
        if (data.key_points && data.key_points.length > 0) {
            checkAndAddPage(25);
            drawSectionSeparator();
            yPosition += 5;
            doc.setFontSize(16);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(59, 130, 246);
            doc.text('Key Discussion Points', leftMargin, yPosition);
            doc.setTextColor(0, 0, 0);
            yPosition += 10;

            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            data.key_points.forEach((point, index) => {
                checkAndAddPage();
                // Add bullet point with circle
                doc.setFillColor(59, 130, 246);
                doc.circle(leftMargin + 2, yPosition - 1.5, 1, 'F');

                const pointLines = doc.splitTextToSize(point, contentWidth - 10);
                pointLines.forEach((line, lineIndex) => {
                    if (lineIndex > 0) checkAndAddPage();
                    doc.text(line, leftMargin + 6, yPosition);
                    yPosition += lineHeight;
                });
                yPosition += 2;
            });
            yPosition += 6;
        }
        
        // Action Items Section
        if (data.action_items && data.action_items.length > 0) {
            checkAndAddPage(25);
            drawSectionSeparator();
            yPosition += 5;
            doc.setFontSize(16);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(59, 130, 246);
            doc.text('Action Items', leftMargin, yPosition);
            doc.setTextColor(0, 0, 0);
            yPosition += 10;

            doc.setFontSize(10);
            data.action_items.forEach((item, index) => {
                checkAndAddPage(20);

                // Add light background box for each action item
                const boxHeight = 18 + (item.context ? 7 : 0);
                doc.setFillColor(249, 250, 251);
                doc.roundedRect(leftMargin, yPosition - 4, contentWidth, boxHeight, 1, 1, 'F');

                doc.setFont('helvetica', 'bold');
                doc.setTextColor(31, 41, 55);
                doc.text(`${index + 1}. ${item.task}`, leftMargin + 3, yPosition);
                yPosition += lineHeight;

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(9);
                doc.setTextColor(75, 85, 99);
                doc.text(`Assigned to: ${item.assigned_to}`, leftMargin + 3, yPosition);
                yPosition += lineHeight;

                // Priority with color coding
                let priorityColor = [107, 114, 128]; // default gray
                const priority = (item.priority || 'Not specified').toLowerCase();
                if (priority.includes('high')) priorityColor = [239, 68, 68]; // red
                else if (priority.includes('medium')) priorityColor = [245, 158, 11]; // orange
                else if (priority.includes('low')) priorityColor = [34, 197, 94]; // green

                doc.text(`Due: ${item.due_date}`, leftMargin + 3, yPosition);
                doc.setTextColor(...priorityColor);
                doc.text(`Priority: ${item.priority || 'Not specified'}`, leftMargin + 60, yPosition);
                doc.setTextColor(0, 0, 0);
                yPosition += lineHeight;

                if (item.context) {
                    doc.setFontSize(9);
                    const contextLines = doc.splitTextToSize(`Context: ${item.context}`, contentWidth - 10);
                    contextLines.forEach(line => {
                        checkAndAddPage();
                        doc.text(line, leftMargin + 3, yPosition);
                        yPosition += lineHeight;
                    });
                }
                yPosition += 7;
            });
            yPosition += 5;
        }
        
        // Decisions Made Section
        if (data.decisions && data.decisions.length > 0) {
            checkAndAddPage(25);
            drawSectionSeparator();
            yPosition += 5;
            doc.setFontSize(16);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(59, 130, 246);
            doc.text('Decisions Made', leftMargin, yPosition);
            doc.setTextColor(0, 0, 0);
            yPosition += 10;

            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            data.decisions.forEach((decision, index) => {
                checkAndAddPage();
                doc.setFillColor(34, 197, 94); // Green
                doc.circle(leftMargin + 2, yPosition - 1.5, 1, 'F');

                const decisionLines = doc.splitTextToSize(decision, contentWidth - 10);
                decisionLines.forEach((line, lineIndex) => {
                    if (lineIndex > 0) checkAndAddPage();
                    doc.text(line, leftMargin + 6, yPosition);
                    yPosition += lineHeight;
                });
                yPosition += 2;
            });
            yPosition += 6;
        }

        // Risks & Concerns Section
        if (data.risks_identified && data.risks_identified.length > 0) {
            checkAndAddPage(25);
            drawSectionSeparator();
            yPosition += 5;
            doc.setFontSize(16);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(239, 68, 68); // Red for risks
            doc.text('Risks & Concerns', leftMargin, yPosition);
            doc.setTextColor(0, 0, 0);
            yPosition += 10;

            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            data.risks_identified.forEach((risk, index) => {
                checkAndAddPage();
                doc.setFillColor(239, 68, 68); // Red
                doc.circle(leftMargin + 2, yPosition - 1.5, 1, 'F');

                const riskLines = doc.splitTextToSize(risk, contentWidth - 10);
                riskLines.forEach((line, lineIndex) => {
                    if (lineIndex > 0) checkAndAddPage();
                    doc.text(line, leftMargin + 6, yPosition);
                    yPosition += lineHeight;
                });
                yPosition += 2;
            });
            yPosition += 6;
        }

        // Next Steps Section
        if (data.next_steps) {
            checkAndAddPage(25);
            drawSectionSeparator();
            yPosition += 5;
            doc.setFontSize(16);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(59, 130, 246);
            doc.text('Next Steps', leftMargin, yPosition);
            doc.setTextColor(0, 0, 0);
            yPosition += 10;

            // Add background for next steps
            doc.setFillColor(243, 244, 246);
            const nextStepsLines = doc.splitTextToSize(data.next_steps, contentWidth - 10);
            const nextStepsHeight = nextStepsLines.length * lineHeight + 6;
            doc.roundedRect(leftMargin - 2, yPosition - 5, contentWidth + 4, nextStepsHeight, 2, 2, 'F');

            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            nextStepsLines.forEach(line => {
                checkAndAddPage();
                doc.text(line, leftMargin + 3, yPosition);
                yPosition += lineHeight;
            });
            yPosition += 8;
        }

        // Save the PDF
        const date = new Date().toISOString().split('T')[0];
        doc.save(`meeting-analysis-${date}.pdf`);
    }

    // Reminder Modal Functionality
    const reminderModal = document.getElementById('reminderModal');
    const reminderModalClose = document.getElementById('reminderModalClose');
    const cancelReminderBtn = document.getElementById('cancelReminderBtn');
    const sendRemindersNowBtn = document.getElementById('sendRemindersNowBtn');
    const actionItemsTableBody = document.getElementById('actionItemsTableBody');
    const selectAllItems = document.getElementById('selectAllItems');
    const selectedCount = document.getElementById('selectedCount');
    const selectedCountFooter = document.getElementById('selectedCountFooter');
    const reminderModalEmpty = document.getElementById('reminderModalEmpty');

    // Add event listener for Send Reminders button
    sendRemindersBtn.addEventListener('click', () => {
        if (currentMeetingData && currentMeetingData.action_items) {
            openReminderModal(currentMeetingData.action_items);
        } else {
            alert('No action items found in this meeting.');
        }
    });

    function openReminderModal(actionItems) {
        if (!actionItems || actionItems.length === 0) {
            actionItemsTableBody.style.display = 'none';
            reminderModalEmpty.style.display = 'block';
        } else {
            reminderModalEmpty.style.display = 'none';
            actionItemsTableBody.style.display = 'table-row-group';
            populateActionItemsTable(actionItems);
        }
        
        reminderModal.style.display = 'flex';
        updateSelectedCount();
    }

    function populateActionItemsTable(actionItems) {
        actionItemsTableBody.innerHTML = '';
        
        actionItems.forEach((item, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="checkbox-col">
                    <input type="checkbox" class="action-item-checkbox" data-index="${index}">
                </td>
                <td class="assignee-col">
                    <div class="assignee-name">${item.assigned_to || 'Unassigned'}</div>
                </td>
                <td class="task-col">
                    <div class="task-text">${item.task}</div>
                    ${item.priority ? `<span class="task-priority priority-${item.priority.toLowerCase().replace(' ', '-')}">${item.priority}</span>` : ''}
                </td>
                <td class="email-col">
                    <input type="email" class="email-input" placeholder="Enter email address" data-index="${index}">
                </td>
            `;
            actionItemsTableBody.appendChild(row);
        });

        // Add event listeners for checkboxes
        const checkboxes = document.querySelectorAll('.action-item-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => {
                updateSelectedCount();
                updateEmailInputState(checkbox);
            });
        });

        // Add event listener for select all checkbox
        selectAllItems.addEventListener('change', () => {
            const isChecked = selectAllItems.checked;
            checkboxes.forEach(checkbox => {
                checkbox.checked = isChecked;
                updateEmailInputState(checkbox);
            });
            updateSelectedCount();
        });

        // Add event listeners for email inputs
        const emailInputs = document.querySelectorAll('.email-input');
        emailInputs.forEach(input => {
            input.addEventListener('input', () => {
                const checkbox = document.querySelector(`.action-item-checkbox[data-index="${input.dataset.index}"]`);
                if (input.value.trim() && !checkbox.checked) {
                    checkbox.checked = true;
                    updateSelectedCount();
                }
            });
        });
    }

    function updateEmailInputState(checkbox) {
        const emailInput = document.querySelector(`.email-input[data-index="${checkbox.dataset.index}"]`);
        if (emailInput) {
            emailInput.disabled = !checkbox.checked;
            if (!checkbox.checked) {
                emailInput.value = '';
            }
        }
    }

    function updateSelectedCount() {
        const checkedBoxes = document.querySelectorAll('.action-item-checkbox:checked').length;
        selectedCount.textContent = checkedBoxes;
        selectedCountFooter.textContent = checkedBoxes;
        
        sendRemindersNowBtn.disabled = checkedBoxes === 0;
        
        // Update select all checkbox state
        const totalCheckboxes = document.querySelectorAll('.action-item-checkbox').length;
        if (checkedBoxes === 0) {
            selectAllItems.indeterminate = false;
            selectAllItems.checked = false;
        } else if (checkedBoxes === totalCheckboxes) {
            selectAllItems.indeterminate = false;
            selectAllItems.checked = true;
        } else {
            selectAllItems.indeterminate = true;
            selectAllItems.checked = false;
        }
    }

    function closeReminderModal() {
        reminderModal.style.display = 'none';
        // Reset form state
        const checkboxes = document.querySelectorAll('.action-item-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = false;
            updateEmailInputState(checkbox);
        });
        selectAllItems.checked = false;
        selectAllItems.indeterminate = false;
        updateSelectedCount();
    }

    // Modal close event listeners
    reminderModalClose.addEventListener('click', closeReminderModal);
    cancelReminderBtn.addEventListener('click', closeReminderModal);
    
    // Close modal when clicking outside
    reminderModal.addEventListener('click', (e) => {
        if (e.target === reminderModal) {
            closeReminderModal();
        }
    });

    // Send reminders functionality
    sendRemindersNowBtn.addEventListener('click', async () => {
        if (!currentUser) {
            alert('Please sign in to send reminders.');
            return;
        }

        const checkedBoxes = document.querySelectorAll('.action-item-checkbox:checked');
        if (checkedBoxes.length === 0) {
            alert('Please select at least one action item to send reminders for.');
            return;
        }

        // Validate email addresses
        const selectedItems = [];
        let hasValidationErrors = false;

        checkedBoxes.forEach(checkbox => {
            const index = parseInt(checkbox.dataset.index);
            const emailInput = document.querySelector(`.email-input[data-index="${index}"]`);
            const email = emailInput.value.trim();
            
            if (!email) {
                emailInput.style.borderColor = '#ef4444';
                hasValidationErrors = true;
                return;
            }
            
            // Basic email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                emailInput.style.borderColor = '#ef4444';
                hasValidationErrors = true;
                return;
            }
            
            emailInput.style.borderColor = '#d1d5db';
            
            if (currentMeetingData && currentMeetingData.action_items) {
                const actionItem = currentMeetingData.action_items[index];
                selectedItems.push({
                    ...actionItem,
                    email: email
                });
            }
        });

        if (hasValidationErrors) {
            alert('Please enter valid email addresses for all selected action items.');
            return;
        }

        // Show loading state
        sendRemindersNowBtn.disabled = true;
        sendRemindersNowBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';

        try {
            // Prepare the request data
            const emailData = {
                meetingId: currentMeetingData.meetingId || null, // Allow null if not available
                selectedItems: selectedItems,
                meetingData: {
                    fileName: 'Meeting Analysis',
                    date: new Date().toISOString(),
                    summary: currentMeetingData.summary || null
                }
            };

            console.log('Sending reminder request:', emailData); // Debug log

            const token = await getAuthToken();
            const response = await fetch('/api/send-reminders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(emailData)
            });

            console.log('Response status:', response.status); // Debug log
            console.log('Response headers:', response.headers); // Debug log

            if (!response.ok) {
                const text = await response.text();
                console.error('Response text:', text);
                throw new Error(`HTTP ${response.status}: ${text}`);
            }

            const result = await response.json();

            if (response.ok) {
                alert(`Reminders sent successfully to ${selectedItems.length} recipient(s)!`);
                closeReminderModal();
            } else {
                throw new Error(result.error || 'Failed to send reminders');
            }

        } catch (error) {
            console.error('Error sending reminders:', error);
            alert('Failed to send reminders: ' + error.message);
        } finally {
            // Reset button state
            sendRemindersNowBtn.disabled = false;
            sendRemindersNowBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Reminders (<span id="selectedCountFooter">0</span>)';
            updateSelectedCount(); // This will update the counter in the button
        }
    });
});