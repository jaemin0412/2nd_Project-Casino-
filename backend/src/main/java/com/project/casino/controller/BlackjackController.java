package com.project.casino.controller;

import java.util.*;
import javax.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import com.project.casino.common.ApiResponse;
import com.project.casino.common.AuthHelper;
import com.project.casino.service.game.blackjack.BlackjackTableService;

@RestController
@RequestMapping("/api/blackjack")
public class BlackjackController {
    @Autowired private BlackjackTableService tables;
    private long number(Map<String,Object> body,String key){Object value=body.get(key);if(!(value instanceof Number)||((Number)value).doubleValue()!=((Number)value).longValue())throw new IllegalArgumentException("Integer "+key+" required");return ((Number)value).longValue();}
    private String text(Map<String,Object> body,String key){Object value=body.get(key);if(!(value instanceof String))throw new IllegalArgumentException(key+" required");return (String)value;}
    @GetMapping("/spectator/tables")
    public ApiResponse<Object> spectatorTables(HttpSession session) {
        AuthHelper.getLoginUserId(session);
        return ApiResponse.ok(tables.spectatorTables());
    }

    @GetMapping("/rooms/{roomId}/spectator")
    public ApiResponse<Object> spectatorState(@PathVariable("roomId") Long roomId, HttpSession session) {
        AuthHelper.getLoginUserId(session);
        return ApiResponse.ok(tables.spectatorState(roomId));
    }
    @GetMapping("/spectate") public ApiResponse<Object> spectate(HttpSession session){AuthHelper.getLoginUserId(session);return ApiResponse.ok(tables.spectate());}
    @PostMapping("/join") public ApiResponse<Object> join(HttpSession session,@RequestBody(required=false) Map<String,Object> body){Integer seat=null;if(body!=null&&body.containsKey("preferredSeat")){long n=number(body,"preferredSeat");if(n<1||n>6)throw new IllegalArgumentException("Seat must be 1 through 6");seat=(int)n;}return ApiResponse.ok(tables.join(AuthHelper.getLoginUserId(session),seat));}
    @GetMapping("/rooms/{roomId}/state") public ApiResponse<Object> state(@PathVariable("roomId") Long roomId,HttpSession session){return ApiResponse.ok(tables.state(roomId,AuthHelper.getLoginUserId(session)));}
    @PostMapping("/rooms/{roomId}/bets") public ApiResponse<Object> bet(@PathVariable("roomId") Long roomId,@RequestBody Map<String,Object> body,HttpSession session){return ApiResponse.ok(tables.bet(roomId,AuthHelper.getLoginUserId(session),number(body,"roundId"),number(body,"betAmount"),text(body,"requestId")));}
    @PostMapping("/rooms/{roomId}/undo") public ApiResponse<Object> undo(@PathVariable("roomId") Long roomId,@RequestBody Map<String,Object> body,HttpSession session){return ApiResponse.ok(tables.undo(roomId,AuthHelper.getLoginUserId(session),number(body,"roundId"),text(body,"requestId")));}
    @PostMapping("/rooms/{roomId}/confirm") public ApiResponse<Object> confirm(@PathVariable("roomId") Long roomId,@RequestBody Map<String,Object> body,HttpSession session){return ApiResponse.ok(tables.confirm(roomId,AuthHelper.getLoginUserId(session),number(body,"roundId"),text(body,"requestId")));}
    @PostMapping("/rooms/{roomId}/actions") public ApiResponse<Object> action(@PathVariable("roomId") Long roomId,@RequestBody Map<String,Object> body,HttpSession session){return ApiResponse.ok(tables.action(roomId,AuthHelper.getLoginUserId(session),number(body,"roundId"),text(body,"handId"),text(body,"action"),number(body,"turnVersion"),text(body,"requestId")));}
    @PostMapping("/rooms/{roomId}/leave") public ApiResponse<Object> leave(@PathVariable("roomId") Long roomId,HttpSession session){tables.leave(roomId,AuthHelper.getLoginUserId(session));return ApiResponse.ok(Collections.singletonMap("left",true));}
}
