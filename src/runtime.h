#ifndef RUNTIME_H
#define RUNTIME_H

#include <napi.h>
#include <uv.h>
#include <map>
#include <string>
#include "actor.h"

class Runtime : public Napi::ObjectWrap<Runtime> {
public:
    static Napi::Object Init(Napi::Env env, Napi::Object exports);
    Runtime(const Napi::CallbackInfo& info);
    ~Runtime();

    void HandleMessage(const std::string& actorId, const std::string& message);
    void HandleDisconnect(const std::string& actorId);

private:
    static Napi::FunctionReference constructor;
    
    Napi::Value Listen(const Napi::CallbackInfo& info);
    Napi::Value SendToUser(const Napi::CallbackInfo& info);
    Napi::Value Broadcast(const Napi::CallbackInfo& info);
    Napi::Value IsOnline(const Napi::CallbackInfo& info);
    
    uv_tcp_t server_;
    std::map<std::string, Actor*> actors_;
    std::map<std::string, std::string> userToActor_;
    
    Napi::FunctionReference onConnect_;
    Napi::FunctionReference onMessage_;
    Napi::FunctionReference onDisconnect_;
    Napi::FunctionReference onStatusChange_;
    
    static void OnConnection(uv_stream_t* server, int status);
    void HandleNewConnection();
};

#endif