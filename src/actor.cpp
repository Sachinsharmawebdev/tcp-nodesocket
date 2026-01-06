#include "actor.h"
#include "runtime.h"
#include <cstring>
#include <iostream>

Actor::Actor(const std::string& id, uv_tcp_t* socket, Runtime* runtime)
    : id_(id), socket_(socket), runtime_(runtime) {
    socket_->data = this;
    StartReading();
}

Actor::~Actor() {
    if (socket_) {
        uv_close((uv_handle_t*)socket_, OnClose);
    }
}

void Actor::StartReading() {
    uv_read_start((uv_stream_t*)socket_, AllocBuffer, OnRead);
}

void Actor::AllocBuffer(uv_handle_t* handle, size_t suggested_size, uv_buf_t* buf) {
    buf->base = new char[suggested_size];
    buf->len = suggested_size;
}

void Actor::OnRead(uv_stream_t* stream, ssize_t nread, const uv_buf_t* buf) {
    Actor* actor = static_cast<Actor*>(stream->data);
    
    if (nread > 0) {
        std::string message(buf->base, nread);
        actor->ProcessMessage(message);
    } else if (nread < 0) {
        if (nread != UV_EOF) {
            std::cerr << "Read error: " << uv_strerror(nread) << std::endl;
        }
        actor->Close();
    }
    
    delete[] buf->base;
}

void Actor::ProcessMessage(const std::string& message) {
    // Remove newlines and trim
    std::string cleanMessage = message;
    while (!cleanMessage.empty() && (cleanMessage.back() == '\n' || cleanMessage.back() == '\r')) {
        cleanMessage.pop_back();
    }
    
    if (!cleanMessage.empty()) {
        runtime_->HandleMessage(id_, cleanMessage);
    }
}

void Actor::Send(const std::string& message) {
    uv_write_t* req = new uv_write_t;
    std::string fullMessage = message + "\n";
    char* data = new char[fullMessage.length()];
    std::memcpy(data, fullMessage.c_str(), fullMessage.length());
    
    uv_buf_t buf = uv_buf_init(data, fullMessage.length());
    req->data = data;
    
    uv_write(req, (uv_stream_t*)socket_, &buf, 1, OnWrite);
}

void Actor::OnWrite(uv_write_t* req, int status) {
    char* data = static_cast<char*>(req->data);
    delete[] data;
    delete req;
    
    if (status) {
        std::cerr << "Write error: " << uv_strerror(status) << std::endl;
    }
}

void Actor::Close() {
    if (socket_) {
        runtime_->HandleDisconnect(id_);
        uv_close((uv_handle_t*)socket_, OnClose);
        socket_ = nullptr;
    }
}

void Actor::OnClose(uv_handle_t* handle) {
    delete handle;
}