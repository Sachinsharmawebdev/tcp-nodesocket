#include "runtime.h"
#include <iostream>
#include <sstream>

Napi::FunctionReference Runtime::constructor;

Napi::Object Runtime::Init(Napi::Env env, Napi::Object exports) {
    Napi::HandleScope scope(env);
    
    Napi::Function func = DefineClass(env, "Runtime", {
        InstanceMethod("listen", &Runtime::Listen),
        InstanceMethod("sendToUser", &Runtime::SendToUser),
        InstanceMethod("broadcast", &Runtime::Broadcast),
        InstanceMethod("isOnline", &Runtime::IsOnline)
    });
    
    constructor = Napi::Persistent(func);
    constructor.SuppressDestruct();
    
    exports.Set("Runtime", func);
    return exports;
}

Runtime::Runtime(const Napi::CallbackInfo& info) : Napi::ObjectWrap<Runtime>(info) {
    uv_tcp_init(uv_default_loop(), &server_);
    server_.data = this;
}

Runtime::~Runtime() {
    for (auto& pair : actors_) {
        delete pair.second;
    }
}

Napi::Value Runtime::Listen(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    if (info.Length() < 2) {
        Napi::TypeError::New(env, "Expected port and options").ThrowAsJavaScriptException();
        return env.Null();
    }
    
    int port = info[0].As<Napi::Number>().Int32Value();
    Napi::Object options = info[1].As<Napi::Object>();
    
    onConnect_ = Napi::Persistent(options.Get("onConnect").As<Napi::Function>());
    onMessage_ = Napi::Persistent(options.Get("onMessage").As<Napi::Function>());
    onDisconnect_ = Napi::Persistent(options.Get("onDisconnect").As<Napi::Function>());
    onStatusChange_ = Napi::Persistent(options.Get("onStatusChange").As<Napi::Function>());
    
    struct sockaddr_in addr;
    uv_ip4_addr("0.0.0.0", port, &addr);
    
    uv_tcp_bind(&server_, (const struct sockaddr*)&addr, 0);
    int result = uv_listen((uv_stream_t*)&server_, 128, OnConnection);
    
    if (result) {
        Napi::Error::New(env, uv_strerror(result)).ThrowAsJavaScriptException();
        return env.Null();
    }
    
    return Napi::Boolean::New(env, true);
}

void Runtime::OnConnection(uv_stream_t* server, int status) {
    Runtime* runtime = static_cast<Runtime*>(server->data);
    if (status < 0) return;
    
    runtime->HandleNewConnection();
}

void Runtime::HandleNewConnection() {
    uv_tcp_t* client = new uv_tcp_t;
    uv_tcp_init(uv_default_loop(), client);
    
    if (uv_accept((uv_stream_t*)&server_, (uv_stream_t*)client) == 0) {
        std::stringstream ss;
        ss << "actor_" << reinterpret_cast<uintptr_t>(client);
        std::string actorId = ss.str();
        
        Actor* actor = new Actor(actorId, client, this);
        actors_[actorId] = actor;
        
        // Call JS onConnect callback
        if (!onConnect_.IsEmpty()) {
            Napi::Env env = onConnect_.Env();
            Napi::Object ctx = Napi::Object::New(env);
            ctx.Set("actorId", actorId);
            
            // Add send method to context
            ctx.Set("send", Napi::Function::New(env, [actor](const Napi::CallbackInfo& info) -> Napi::Value {
                std::string message = info[0].As<Napi::String>().Utf8Value();
                actor->Send(message);
                return info.Env().Undefined();
            }));
            
            // Add close method to context
            ctx.Set("close", Napi::Function::New(env, [actor](const Napi::CallbackInfo& info) -> Napi::Value {
                actor->Close();
                return info.Env().Undefined();
            }));
            
            onConnect_.Call({ctx});
        }
    } else {
        uv_close((uv_handle_t*)client, [](uv_handle_t* handle) {
            delete handle;
        });
    }
}

void Runtime::HandleMessage(const std::string& actorId, const std::string& message) {
    if (!onMessage_.IsEmpty()) {
        Napi::Env env = onMessage_.Env();
        Napi::Object ctx = Napi::Object::New(env);
        ctx.Set("actorId", actorId);
        
        auto it = actors_.find(actorId);
        if (it != actors_.end()) {
            Actor* actor = it->second;
            ctx.Set("send", Napi::Function::New(env, [actor](const Napi::CallbackInfo& info) -> Napi::Value {
                std::string msg = info[0].As<Napi::String>().Utf8Value();
                actor->Send(msg);
                return info.Env().Undefined();
            }));
        }
        
        onMessage_.Call({ctx, Napi::String::New(env, message)});
    }
}

void Runtime::HandleDisconnect(const std::string& actorId) {
    auto it = actors_.find(actorId);
    if (it != actors_.end()) {
        delete it->second;
        actors_.erase(it);
        
        // Remove from user mapping
        for (auto userIt = userToActor_.begin(); userIt != userToActor_.end(); ++userIt) {
            if (userIt->second == actorId) {
                userToActor_.erase(userIt);
                break;
            }
        }
        
        if (!onDisconnect_.IsEmpty()) {
            Napi::Env env = onDisconnect_.Env();
            Napi::Object ctx = Napi::Object::New(env);
            ctx.Set("actorId", actorId);
            onDisconnect_.Call({ctx});
        }
    }
}

Napi::Value Runtime::SendToUser(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    std::string userId = info[0].As<Napi::String>().Utf8Value();
    std::string payload = info[1].As<Napi::String>().Utf8Value();
    
    auto it = userToActor_.find(userId);
    if (it != userToActor_.end()) {
        auto actorIt = actors_.find(it->second);
        if (actorIt != actors_.end()) {
            actorIt->second->Send(payload);
            return Napi::Boolean::New(env, true);
        }
    }
    
    return Napi::Boolean::New(env, false);
}

Napi::Value Runtime::Broadcast(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    std::string payload = info[0].As<Napi::String>().Utf8Value();
    
    for (auto& pair : actors_) {
        pair.second->Send(payload);
    }
    
    return Napi::Boolean::New(env, true);
}

Napi::Value Runtime::IsOnline(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    std::string userId = info[0].As<Napi::String>().Utf8Value();
    
    bool online = userToActor_.find(userId) != userToActor_.end();
    return Napi::Boolean::New(env, online);
}