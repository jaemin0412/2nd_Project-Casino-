package com.project.casino.controller;
import java.util.Map;
import javax.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import com.project.casino.common.ApiResponse;
import com.project.casino.common.AuthHelper;
import com.project.casino.service.game.baccarat.BaccaratTableService;

@RestController
@RequestMapping("/api/baccarat")
public class BaccaratController {
    @Autowired private BaccaratTableService tables;
    @PostMapping("/join") public ApiResponse<Object> join(HttpSession session,@RequestBody(required=false) Map<String,Object> body){
        Integer seat=null;Object value=body==null?null:body.get("preferredSeat");
        if(value!=null){if(!(value instanceof Number)||((Number)value).doubleValue()!=((Number)value).intValue())throw new IllegalArgumentException("Integer seat required");seat=((Number)value).intValue();if(seat<1||seat>10)throw new IllegalArgumentException("Seat out of range");}
        return ApiResponse.ok(tables.join(AuthHelper.getLoginUserId(session),seat));
    }
    @GetMapping("/spectate") public ApiResponse<Object> spectate(HttpSession session){AuthHelper.getLoginUserId(session);return ApiResponse.ok(tables.spectate());}
    @GetMapping("/rooms/{roomId}/state") public ApiResponse<Object> state(@PathVariable("roomId") Long roomId,HttpSession session){return ApiResponse.ok(tables.state(roomId,AuthHelper.getLoginUserId(session)));}
    @PostMapping("/rooms/{roomId}/bets") public ApiResponse<Object> bet(@PathVariable("roomId") Long roomId,@RequestBody Map<String,Object> body,HttpSession session){
        if(!(body.get("roundId") instanceof Number)||!(body.get("betAmount") instanceof Number))throw new IllegalArgumentException("Round and amount required");
        long amount=((Number)body.get("betAmount")).longValue();
        if(((Number)body.get("betAmount")).doubleValue()!=amount)throw new IllegalArgumentException("Integer chip amount required");
        return ApiResponse.ok(tables.bet(roomId,AuthHelper.getLoginUserId(session),((Number)body.get("roundId")).longValue(),String.valueOf(body.get("betOption")),amount));
    }
    @PostMapping("/rooms/{roomId}/leave") public ApiResponse<Object> leave(@PathVariable("roomId") Long roomId,HttpSession session){tables.leave(roomId,AuthHelper.getLoginUserId(session));return ApiResponse.ok(null);}
}
