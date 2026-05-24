export async function onRequest(context) {
    const { request, env } = context;
    const url = new URL(request.url);

    // 处理OPTIONS预检请求（解决跨域）
    if (request.method === "OPTIONS") {
        return new Response(null, {
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "POST, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type"
            }
        });
    }

    // 只处理 /api 路径的POST请求
    if (request.method === "POST" && url.pathname === "/api") {
        try {
            const reqData = await request.json();

            // 注册逻辑
            if (reqData.action === "register") {
                const existingUser = await env.MY_DATABASE.prepare(
                    "SELECT * FROM users WHERE username = ?"
                ).bind(reqData.username).first();

                if (existingUser) {
                    return new Response(JSON.stringify({ error: "用户名已被注册" }), {
                        status: 400,
                        headers: {
                            "Content-Type": "application/json",
                            "Access-Control-Allow-Origin": "*"
                        }
                    });
                }

                await env.MY_DATABASE.prepare(
                    "INSERT INTO users (username, password) VALUES (?, ?)"
                ).bind(reqData.username, reqData.password).run();

                return new Response(JSON.stringify({ success: true }), {
                    headers: {
                        "Content-Type": "application/json",
                        "Access-Control-Allow-Origin": "*"
                    }
                });
            }

            // 登录逻辑
            if (reqData.action === "login") {
                const user = await env.MY_DATABASE.prepare(
                    "SELECT * FROM users WHERE username = ? AND password = ?"
                ).bind(reqData.username, reqData.password).first();

                if (user) {
                    return new Response(JSON.stringify({ success: true, username: user.username }), {
                        headers: {
                            "Content-Type": "application/json",
                            "Access-Control-Allow-Origin": "*"
                        }
                    });
                } else {
                    return new Response(JSON.stringify({ error: "用户名或密码错误" }), {
                        status: 401,
                        headers: {
                            "Content-Type": "application/json",
                            "Access-Control-Allow-Origin": "*"
                        }
                    });
                }
            }

            return new Response(JSON.stringify({ error: "无效的操作" }), {
                status: 400,
                headers: {
                    "Content-Type": "application/json",
                    "Access-Control-Allow-Origin": "*"
                }
            });

        } catch (error) {
            console.error(error);
            return new Response(JSON.stringify({ error: "服务器异常" }), {
                status: 500,
                headers: {
                    "Content-Type": "application/json",
                    "Access-Control-Allow-Origin": "*"
                }
            });
        }
    }

    // 其他请求返回404
    return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
        headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*"
        }
    });
}