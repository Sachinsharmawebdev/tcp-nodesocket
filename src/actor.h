#ifndef ACTOR_H
#define ACTOR_H

#include <napi.h>
#include <uv.h>
#include <string>
#include <queue>

class Runtime;

class Actor {
public:
    Actor(const std::string& id, uv_tcp_t* socket, Runtime* runtime);
    ~Actor();
    
    void Send(const std::string& message);
    void Close();
    
    const std::string& GetId() const { return id_; }
    
private:
    std::string id_;
    uv_tcp_t* socket_;
    Runtime* runtime_;
    std::queue<std::string> messageQueue_;
    
    static void OnRead(uv_stream_t* stream, ssize_t nread, const uv_buf_t* buf);
    static void OnWrite(uv_write_t* req, int status);
    static void OnClose(uv_handle_t* handle);
    static void AllocBuffer(uv_handle_t* handle, size_t suggested_size, uv_buf_t* buf);
    
    void StartReading();
    void ProcessMessage(const std::string& message);
};

#endif