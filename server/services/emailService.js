const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  async initializeTransporter() {
    try {
      // For development, we'll use Gmail SMTP
      // In production, you'd use a dedicated email service like SendGrid, AWS SES, etc.
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER, // Your Gmail address
          pass: process.env.EMAIL_APP_PASSWORD // Your Gmail app password
        }
      });

      // Verify connection
      await this.transporter.verify();
      console.log('Email service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize email service:', error.message);
      console.log('Email notifications will be disabled');
    }
  }

  async sendActionItemEmail(recipientEmail, recipientName, actionItems, meetingDetails) {
    if (!this.transporter) {
      throw new Error('Email service not available');
    }

    try {
      const emailContent = this.generateActionItemEmail(recipientName, actionItems, meetingDetails);

      const mailOptions = {
        from: {
          name: 'Meeting Analytics',
          address: process.env.EMAIL_USER
        },
        to: recipientEmail,
        subject: `Action Items from ${meetingDetails.fileName || 'Your Meeting'}`,
        html: emailContent.html,
        text: emailContent.text
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log(`Action items email sent to ${recipientEmail}`);
      
      return {
        success: true,
        messageId: result.messageId,
        recipient: recipientEmail
      };
    } catch (error) {
      console.error(`Failed to send email to ${recipientEmail}:`, error.message);
      throw error;
    }
  }

  async sendMeetingSummaryEmail(recipientEmails, meetingData, senderName) {
    if (!this.transporter) {
      throw new Error('Email service not available');
    }

    const results = [];

    for (const email of recipientEmails) {
      try {
        const emailContent = this.generateSummaryEmail(meetingData, senderName);

        const mailOptions = {
          from: {
            name: 'Meeting Analytics',
            address: process.env.EMAIL_USER
          },
          to: email,
          subject: `Meeting Summary: ${meetingData.fileName || 'Meeting Analysis'}`,
          html: emailContent.html,
          text: emailContent.text
        };

        const result = await this.transporter.sendMail(mailOptions);
        console.log(`Summary email sent to ${email}`);
        
        results.push({
          success: true,
          messageId: result.messageId,
          recipient: email
        });
      } catch (error) {
        console.error(`Failed to send summary email to ${email}:`, error.message);
        results.push({
          success: false,
          error: error.message,
          recipient: email
        });
      }
    }

    return results;
  }

  generateActionItemEmail(recipientName, actionItems, meetingDetails) {
    const date = new Date().toLocaleDateString();
    
    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
        .content { background: #f9fafb; padding: 20px; }
        .action-item { background: white; padding: 15px; margin: 10px 0; border-left: 4px solid #667eea; border-radius: 4px; }
        .priority-high { border-left-color: #ef4444; }
        .priority-medium { border-left-color: #f59e0b; }
        .priority-low { border-left-color: #10b981; }
        .footer { background: #374151; color: white; padding: 15px; text-align: center; border-radius: 0 0 8px 8px; font-size: 12px; }
        .task { font-weight: bold; margin-bottom: 5px; }
        .details { color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📋 Your Action Items</h1>
            <p>From: ${meetingDetails.fileName || 'Meeting'}</p>
            <p>Date: ${date}</p>
        </div>
        
        <div class="content">
            <p>Hi ${recipientName || 'there'},</p>
            <p>Here are the action items assigned to you from the recent meeting:</p>
            
            <h3 style="color: #1f2937; margin: 20px 0 15px 0;">✅ Your Action Items</h3>
            
            ${actionItems.map(item => `
                <div class="action-item priority-${(item.priority || 'medium').toLowerCase()}">
                    <div class="task">${item.task}</div>
                    <div class="details">
                        <strong>Due Date:</strong> ${item.due_date || 'Not specified'}<br>
                        <strong>Priority:</strong> ${item.priority || 'Not specified'}<br>
                        ${item.context ? `<strong>Context:</strong> ${item.context}<br>` : ''}
                    </div>
                </div>
            `).join('')}
            
            ${meetingDetails.summary ? `
                <div style="background: #f0f9ff; border-left: 4px solid #0ea5e9; padding: 15px; margin: 20px 0; border-radius: 4px;">
                    <h3 style="margin: 0 0 10px 0; color: #0c4a6e;">📋 Meeting Summary</h3>
                    <p style="margin: 0; line-height: 1.6;">${meetingDetails.summary}</p>
                </div>
            ` : ''}
            
            <p>Please let the team know if you have any questions about these action items.</p>
            <p>Best regards,<br>Meeting Analytics Team</p>
        </div>
        
        <div class="footer">
            This email was automatically generated by Meeting Analytics
        </div>
    </div>
</body>
</html>`;

    const text = `
Action Items from ${meetingDetails.fileName || 'Meeting'}
Generated on ${date}

Hi ${recipientName || 'there'},

Here are the action items assigned to you from the recent meeting:

YOUR ACTION ITEMS
==================
${actionItems.map((item, index) => `
${index + 1}. ${item.task}
   Due Date: ${item.due_date || 'Not specified'}
   Priority: ${item.priority || 'Not specified'}
   ${item.context ? `Context: ${item.context}` : ''}
`).join('\n')}

${meetingDetails.summary ? `
MEETING SUMMARY
===============
${meetingDetails.summary}

` : ''}Please let the team know if you have any questions about these action items.

Best regards,
Meeting Analytics Team

---
This email was automatically generated by Meeting Analytics
`;

    return { html, text };
  }

  generateSummaryEmail(meetingData, senderName) {
    const date = new Date().toLocaleDateString();
    
    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
        .content { background: #f9fafb; padding: 20px; }
        .section { margin: 20px 0; }
        .section h3 { color: #1f2937; border-bottom: 2px solid #e5e7eb; padding-bottom: 5px; }
        .key-points li { margin: 5px 0; }
        .footer { background: #374151; color: white; padding: 15px; text-align: center; border-radius: 0 0 8px 8px; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📊 Meeting Summary</h1>
            <p>File: ${meetingData.fileName || 'Meeting Analysis'}</p>
            <p>Date: ${date}</p>
            <p>Shared by: ${senderName}</p>
        </div>
        
        <div class="content">
            ${meetingData.analysis?.summary ? `
                <div class="section">
                    <h3>📝 Executive Summary</h3>
                    <p>${meetingData.analysis.summary}</p>
                </div>
            ` : ''}
            
            ${meetingData.analysis?.key_points?.length ? `
                <div class="section">
                    <h3>🔑 Key Discussion Points</h3>
                    <ul class="key-points">
                        ${meetingData.analysis.key_points.map(point => `<li>${point}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
            
            ${meetingData.analysis?.action_items?.length ? `
                <div class="section">
                    <h3>✅ Action Items</h3>
                    <p>Total action items identified: ${meetingData.analysis.action_items.length}</p>
                    <p><em>Individual action item assignments will be sent separately if applicable.</em></p>
                </div>
            ` : ''}
            
            ${meetingData.analysis?.decisions?.length ? `
                <div class="section">
                    <h3>⚖️ Decisions Made</h3>
                    <ul>
                        ${meetingData.analysis.decisions.map(decision => `<li>${decision}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
        </div>
        
        <div class="footer">
            This summary was automatically generated by Meeting Analytics
        </div>
    </div>
</body>
</html>`;

    const text = `
Meeting Summary: ${meetingData.fileName || 'Meeting Analysis'}
Generated on ${date}
Shared by: ${senderName}

${meetingData.analysis?.summary ? `
EXECUTIVE SUMMARY
${meetingData.analysis.summary}

` : ''}${meetingData.analysis?.key_points?.length ? `
KEY DISCUSSION POINTS
${meetingData.analysis.key_points.map((point, index) => `${index + 1}. ${point}`).join('\n')}

` : ''}${meetingData.analysis?.action_items?.length ? `
ACTION ITEMS
Total action items identified: ${meetingData.analysis.action_items.length}
(Individual assignments will be sent separately if applicable)

` : ''}${meetingData.analysis?.decisions?.length ? `
DECISIONS MADE
${meetingData.analysis.decisions.map((decision, index) => `${index + 1}. ${decision}`).join('\n')}

` : ''}

---
This summary was automatically generated by Meeting Analytics
`;

    return { html, text };
  }
}

module.exports = new EmailService();