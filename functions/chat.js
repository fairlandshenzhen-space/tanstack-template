const { OpenAI } = require("openai");
const { Resend } = require("resend");

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const resend = new Resend(process.env.RESEND_API_KEY); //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

exports.handler = async (event) => {
    const { message, history } = JSON.parse(event.body);

    // 1. 这里就是你的 SOP 逻辑所在！
    const systemInstruction = {
        role: "system",
        content: `你是一个专业的海外客服。
        SOP 逻辑：
        - 如果用户问资料库，给链接：https://yourdocs.com
        - 如果是技术故障，请先询问错误代码。
        - 如果无法解决，回复中必须包含 'I will record this issue and email our support team'。`
    };

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [systemInstruction, ...history, { role: "user", content: message }],
        });

        const aiReply = response.choices[0].message.content;

        // 2. 自动检测是否需要发邮件
        if (aiReply.includes("email our support team")) {
            await resend.emails.send({
                from: 'onboarding@resend.dev',
                to: 'fairlandshenzhen@gmail.com', // 
                subject: 'New Support Escalation',
                html: `<p><strong>User Question:</strong> ${message}</p><p><strong>AI Reply:</strong> ${aiReply}</p>`
            });
        }

        return {
            statusCode: 200,
            body: JSON.stringify({ reply: aiReply }),
        };
    } catch (error) {
        return { statusCode: 500, body: error.toString() };
    }
};
