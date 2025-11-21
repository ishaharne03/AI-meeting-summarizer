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
    
    let currentMeetingData = null;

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

    removeFile.addEventListener('click', (e) => {
        e.stopPropagation();
        uploadForm.reset();
        resetFileDisplay();
    });

    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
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
            const response = await fetch('/api/analyze-meeting', {
                method: 'POST',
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

        document.getElementById('summary').textContent = data.summary || 'No summary available';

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
        
        // Title
        doc.setFontSize(20);
        doc.setFont(undefined, 'bold');
        doc.text('Meeting Analysis Report', leftMargin, yPosition);
        yPosition += 15;
        
        // Date
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        doc.setTextColor(100);
        doc.text(`Generated: ${new Date().toLocaleString()}`, leftMargin, yPosition);
        doc.setTextColor(0);
        yPosition += 10;
        
        // Meeting Details
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        doc.text('Meeting Details', leftMargin, yPosition);
        yPosition += 8;
        
        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        doc.text(`Duration: ${data.duration || 'Not specified'}`, leftMargin, yPosition);
        yPosition += lineHeight;
        doc.text(`Type: ${data.meeting_type || 'Other'}`, leftMargin, yPosition);
        yPosition += lineHeight;
        doc.text(`Sentiment: ${data.sentiment || 'Neutral'}`, leftMargin, yPosition);
        yPosition += lineHeight;
        doc.text(`Follow-up Required: ${data.follow_up_required ? 'Yes' : 'No'}`, leftMargin, yPosition);
        yPosition += 12;
        
        // Participants
        if (data.participants && data.participants.length > 0) {
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Participants', leftMargin, yPosition);
            yPosition += 8;
            
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            const participantsText = data.participants.join(', ');
            const participantLines = doc.splitTextToSize(participantsText, contentWidth);
            participantLines.forEach(line => {
                if (yPosition > pageHeight) {
                    doc.addPage();
                    yPosition = 20;
                }
                doc.text(line, leftMargin, yPosition);
                yPosition += lineHeight;
            });
            yPosition += 5;
        }
        
        // Summary
        if (data.summary) {
            if (yPosition > pageHeight - 30) {
                doc.addPage();
                yPosition = 20;
            }
            
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Summary', leftMargin, yPosition);
            yPosition += 8;
            
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            const summaryLines = doc.splitTextToSize(data.summary, contentWidth);
            summaryLines.forEach(line => {
                if (yPosition > pageHeight) {
                    doc.addPage();
                    yPosition = 20;
                }
                doc.text(line, leftMargin, yPosition);
                yPosition += lineHeight;
            });
            yPosition += 5;
        }
        
        // Key Points
        if (data.key_points && data.key_points.length > 0) {
            if (yPosition > pageHeight - 20) {
                doc.addPage();
                yPosition = 20;
            }
            
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Key Points', leftMargin, yPosition);
            yPosition += 8;
            
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            data.key_points.forEach((point, index) => {
                const pointLines = doc.splitTextToSize(`${index + 1}. ${point}`, contentWidth - 5);
                pointLines.forEach(line => {
                    if (yPosition > pageHeight) {
                        doc.addPage();
                        yPosition = 20;
                    }
                    doc.text(line, leftMargin + 2, yPosition);
                    yPosition += lineHeight;
                });
            });
            yPosition += 5;
        }
        
        // Action Items
        if (data.action_items && data.action_items.length > 0) {
            if (yPosition > pageHeight - 20) {
                doc.addPage();
                yPosition = 20;
            }
            
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Action Items', leftMargin, yPosition);
            yPosition += 8;
            
            doc.setFontSize(10);
            data.action_items.forEach((item, index) => {
                if (yPosition > pageHeight - 15) {
                    doc.addPage();
                    yPosition = 20;
                }
                
                doc.setFont(undefined, 'bold');
                doc.text(`${index + 1}. ${item.task}`, leftMargin + 2, yPosition);
                yPosition += lineHeight;
                
                doc.setFont(undefined, 'normal');
                doc.text(`   Assigned to: ${item.assigned_to}`, leftMargin + 2, yPosition);
                yPosition += lineHeight;
                doc.text(`   Due: ${item.due_date} | Priority: ${item.priority}`, leftMargin + 2, yPosition);
                yPosition += lineHeight;
                
                if (item.context) {
                    const contextLines = doc.splitTextToSize(`   Context: ${item.context}`, contentWidth - 10);
                    contextLines.forEach(line => {
                        if (yPosition > pageHeight) {
                            doc.addPage();
                            yPosition = 20;
                        }
                        doc.text(line, leftMargin + 2, yPosition);
                        yPosition += lineHeight;
                    });
                }
                yPosition += 3;
            });
            yPosition += 5;
        }
        
        // Decisions
        if (data.decisions && data.decisions.length > 0) {
            if (yPosition > pageHeight - 20) {
                doc.addPage();
                yPosition = 20;
            }
            
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Decisions Made', leftMargin, yPosition);
            yPosition += 8;
            
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            data.decisions.forEach((decision, index) => {
                const decisionLines = doc.splitTextToSize(`${index + 1}. ${decision}`, contentWidth - 5);
                decisionLines.forEach(line => {
                    if (yPosition > pageHeight) {
                        doc.addPage();
                        yPosition = 20;
                    }
                    doc.text(line, leftMargin + 2, yPosition);
                    yPosition += lineHeight;
                });
            });
            yPosition += 5;
        }
        
        // Risks
        if (data.risks_identified && data.risks_identified.length > 0) {
            if (yPosition > pageHeight - 20) {
                doc.addPage();
                yPosition = 20;
            }
            
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Risks & Concerns', leftMargin, yPosition);
            yPosition += 8;
            
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            data.risks_identified.forEach((risk, index) => {
                const riskLines = doc.splitTextToSize(`${index + 1}. ${risk}`, contentWidth - 5);
                riskLines.forEach(line => {
                    if (yPosition > pageHeight) {
                        doc.addPage();
                        yPosition = 20;
                    }
                    doc.text(line, leftMargin + 2, yPosition);
                    yPosition += lineHeight;
                });
            });
            yPosition += 5;
        }
        
        // Next Steps
        if (data.next_steps) {
            if (yPosition > pageHeight - 20) {
                doc.addPage();
                yPosition = 20;
            }
            
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Next Steps', leftMargin, yPosition);
            yPosition += 8;
            
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            const nextStepsLines = doc.splitTextToSize(data.next_steps, contentWidth);
            nextStepsLines.forEach(line => {
                if (yPosition > pageHeight) {
                    doc.addPage();
                    yPosition = 20;
                }
                doc.text(line, leftMargin, yPosition);
                yPosition += lineHeight;
            });
            yPosition += 5;
        }
        
        // Transcript (on new page)
        if (data.transcript) {
            doc.addPage();
            yPosition = 20;
            
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Full Transcript', leftMargin, yPosition);
            yPosition += 10;
            
            doc.setFontSize(9);
            doc.setFont(undefined, 'normal');
            const transcriptLines = doc.splitTextToSize(data.transcript, contentWidth);
            transcriptLines.forEach(line => {
                if (yPosition > pageHeight) {
                    doc.addPage();
                    yPosition = 20;
                }
                doc.text(line, leftMargin, yPosition);
                yPosition += 6;
            });
        }
        
        // Save the PDF
        const date = new Date().toISOString().split('T')[0];
        doc.save(`meeting-analysis-${date}.pdf`);
    }
});